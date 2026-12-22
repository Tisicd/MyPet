"""Reglas de negocio de Lost & Found: auditoría, notificaciones y matching."""
import json
from datetime import UTC, datetime
from types import SimpleNamespace

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.matching import MATCH_THRESHOLD, get_matcher, haversine_km
from app.models import (
    CaseMatch,
    CaseStatus,
    CaseType,
    EventLog,
    EventType,
    LostFoundCase,
    Notification,
    NotificationType,
    PetProfile,
    Sighting,
    User,
)
from app.schemas import CaseDetailOut, PublicCaseOut, SightingOut

ALLOWED_TRANSITIONS: dict[CaseStatus, set[CaseStatus]] = {
    CaseStatus.active: {CaseStatus.searching, CaseStatus.possible_match, CaseStatus.recovered, CaseStatus.closed},
    CaseStatus.searching: {CaseStatus.possible_match, CaseStatus.recovered, CaseStatus.closed},
    CaseStatus.possible_match: {CaseStatus.searching, CaseStatus.recovered, CaseStatus.closed},
    CaseStatus.recovered: {CaseStatus.closed},
    CaseStatus.closed: set(),
}

# Estados en los que un caso sigue "vivo": acepta avistamientos y matching.
MATCHABLE_STATUSES = {CaseStatus.active, CaseStatus.searching, CaseStatus.possible_match}


def blur_coordinates(lat: float, lng: float, radius_m: int) -> tuple[float, float]:
    if radius_m <= 0:
        return lat, lng
    step = radius_m / 111_000
    return round(lat / step) * step, round(lng / step) * step


def _photo_url(case: LostFoundCase) -> str | None:
    pet = case.pet
    if pet and pet.photos:
        return pet.photos[0].url
    return None


def build_public_case(case: LostFoundCase) -> PublicCaseOut:
    lat, lng = blur_coordinates(case.latitude, case.longitude, case.privacy_radius_m)
    show_contact = case.show_contact_publicly
    return PublicCaseOut(
        id=case.id,
        public_token=case.public_token,
        case_type=case.case_type,
        status=case.status,
        title=case.title,
        description=case.description,
        species=case.species,
        latitude=lat,
        longitude=lng,
        search_radius_km=case.search_radius_km,
        last_seen_at=case.last_seen_at,
        contact_name=case.contact_name if show_contact else None,
        contact_phone=case.contact_phone if show_contact else None,
        photo_url=_photo_url(case),
        created_at=case.created_at,
        updated_at=case.updated_at,
        recovered_at=case.recovered_at,
    )


def build_case_detail(case: LostFoundCase, sightings_count: int = 0, matches_count: int = 0) -> CaseDetailOut:
    base = build_public_case(case)
    return CaseDetailOut(
        **base.model_dump(),
        owner_id=case.owner_id,
        pet_id=case.pet_id,
        exact_latitude=case.latitude,
        exact_longitude=case.longitude,
        contact_email=case.contact_email,
        pet=case.pet,
        sightings_count=sightings_count,
        matches_count=matches_count,
    )


def build_sighting(sighting: Sighting, reporter_name: str = "") -> SightingOut:
    out = SightingOut.model_validate(sighting)
    out.reporter_name = reporter_name
    return out


async def log_event(
    db: AsyncSession,
    event_type: EventType,
    *,
    case_id=None,
    actor_id=None,
    detail: str = "",
) -> None:
    db.add(EventLog(case_id=case_id, actor_id=actor_id, event_type=event_type, detail=detail))


async def notify(
    db: AsyncSession,
    user_id,
    type: NotificationType,
    title: str,
    *,
    body: str = "",
    case_id=None,
) -> None:
    db.add(Notification(user_id=user_id, case_id=case_id, type=type, title=title, body=body))


def _observed_subject(case: LostFoundCase, lat: float, lng: float) -> SimpleNamespace:
    """Vista de un caso con la ubicación del avistamiento más reciente."""
    return SimpleNamespace(
        species=case.species,
        breed=case.breed,
        sex=case.sex,
        size=case.size,
        color=case.color,
        latitude=lat,
        longitude=lng,
        search_radius_km=case.search_radius_km,
        last_seen_at=case.last_seen_at,
    )


async def run_matching(
    db: AsyncSession,
    case: LostFoundCase,
    observed: tuple[float, float] | None = None,
) -> list[CaseMatch]:
    if case.status not in MATCHABLE_STATUSES:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="No se puede buscar coincidencias para un caso cerrado o recuperado",
        )

    target = CaseType.lost if case.case_type == CaseType.found else CaseType.found
    query = (
        select(LostFoundCase)
        .options(selectinload(LostFoundCase.pet).selectinload(PetProfile.photos))
        .where(
            LostFoundCase.id != case.id,
            LostFoundCase.case_type == target,
            LostFoundCase.status.in_(MATCHABLE_STATUSES),
        )
    )
    if case.species:
        query = query.where(
            (LostFoundCase.species == case.species) | (LostFoundCase.species.is_(None))
        )
    candidates = (await db.execute(query)).scalars().all()

    matcher = get_matcher()
    case_subject = _observed_subject(case, *observed) if observed else case
    created: list[CaseMatch] = []
    for candidate in candidates:
        if case.case_type == CaseType.found:
            lost, found = candidate, case_subject
        else:
            lost, found = case_subject, candidate
        result = matcher.score(lost, found)
        if result.score < MATCH_THRESHOLD:
            continue

        lost_id, found_id = (
            (candidate.id, case.id)
            if case.case_type == CaseType.found
            else (case.id, candidate.id)
        )
        duplicate = await db.scalar(
            select(CaseMatch).where(
                CaseMatch.lost_case_id == lost_id, CaseMatch.found_case_id == found_id
            )
        )
        if duplicate:
            continue

        match = CaseMatch(
            lost_case_id=lost_id,
            found_case_id=found_id,
            score=round(result.score, 4),
            factors=json.dumps(result.factors, ensure_ascii=False),
        )
        db.add(match)
        created.append(match)
        await log_event(
            db,
            EventType.match_found,
            case_id=case.id,
            detail=f"Coincidencia {result.score:.0%} con caso {candidate.title}",
        )
        await notify(
            db,
            case.owner_id,
            NotificationType.match,
            "Posible coincidencia encontrada",
            body=f"Tu caso '{case.title}' coincide con '{candidate.title}' ({result.score:.0%})",
            case_id=case.id,
        )
        await notify(
            db,
            candidate.owner_id,
            NotificationType.match,
            "Posible coincidencia encontrada",
            body=f"El caso '{candidate.title}' coincide con '{case.title}' ({result.score:.0%})",
            case_id=candidate.id,
        )

    if created and case.status in (CaseStatus.active, CaseStatus.searching):
        previous = case.status
        case.status = CaseStatus.possible_match
        await log_event(
            db,
            EventType.status_changed,
            case_id=case.id,
            detail=f"Estado: {previous.value} → possible_match",
        )
    return created


async def add_sighting(db: AsyncSession, case: LostFoundCase, reporter: User, data) -> Sighting:
    if case.status not in MATCHABLE_STATUSES:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="No se aceptan avistamientos en un caso cerrado o recuperado",
        )
    sighting = Sighting(
        case_id=case.id,
        reporter_id=reporter.id,
        description=data.description,
        photo_url=data.photo_url,
        latitude=data.latitude,
        longitude=data.longitude,
        occurred_at=data.occurred_at or datetime.now(UTC),
    )
    db.add(sighting)
    await log_event(
        db,
        EventType.sighting_added,
        case_id=case.id,
        actor_id=reporter.id,
        detail=data.description[:280],
    )
    if case.owner_id != reporter.id:
        await notify(
            db,
            case.owner_id,
            NotificationType.sighting,
            "Nuevo avistamiento",
            body=f"{reporter.full_name} reportó un avistamiento en '{case.title}'",
            case_id=case.id,
        )
    # Un avistamiento es una nueva evidencia: relanza el matching desde su ubicación.
    await run_matching(db, case, observed=(data.latitude, data.longitude))
    return sighting


async def change_status(
    db: AsyncSession, case: LostFoundCase, new_status: CaseStatus, actor: User
) -> None:
    if new_status == case.status:
        return
    if new_status not in ALLOWED_TRANSITIONS[case.status]:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Transición inválida: {case.status.value} → {new_status.value}",
        )
    previous = case.status
    case.status = new_status
    if new_status == CaseStatus.recovered:
        case.recovered_at = datetime.now(UTC)
    event = EventType.recovered if new_status == CaseStatus.recovered else (
        EventType.closed if new_status == CaseStatus.closed else EventType.status_changed
    )
    await log_event(
        db,
        event,
        case_id=case.id,
        actor_id=actor.id,
        detail=f"Estado: {previous.value} → {new_status.value}",
    )
    if case.owner_id != actor.id:
        await notify(
            db,
            case.owner_id,
            NotificationType.case_update,
            "Cambio de estado en tu caso",
            body=f"'{case.title}' pasó a {new_status.value}",
            case_id=case.id,
        )
