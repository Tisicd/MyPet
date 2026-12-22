import json
from datetime import datetime
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import HTMLResponse
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.auth import get_current_user
from app.config import settings
from app.database import get_db
from app.matching import haversine_km
from app.models import (
    CaseMatch,
    CaseStatus,
    CaseType,
    EventLog,
    EventType,
    LostFoundCase,
    MatchStatus,
    Notification,
    PetPhoto,
    PetProfile,
    PetSex,
    PetSize,
    PetSpecies,
    Sighting,
    User,
    UserRole,
)
from app.schemas import (
    CaseCreate,
    CaseDetailOut,
    CaseMapOut,
    CaseStatusUpdate,
    EventOut,
    MatchOut,
    MatchStatusUpdate,
    NotificationOut,
    PetCreate,
    PetOut,
    PetPhotoCreate,
    PetUpdate,
    PublicCaseOut,
    SightingCreate,
    SightingOut,
)
from app.services import (
    add_sighting,
    build_case_detail,
    build_public_case,
    build_sighting,
    change_status,
    log_event,
    run_matching,
)

router = APIRouter(prefix="/lostfound", tags=["Perdidos y Encontrados"])

CASE_LOAD = selectinload(LostFoundCase.pet).selectinload(PetProfile.photos)


async def _load_pet(db: AsyncSession, pet_id: UUID) -> PetProfile:
    result = await db.execute(
        select(PetProfile).options(selectinload(PetProfile.photos)).where(PetProfile.id == pet_id)
    )
    pet = result.scalar_one_or_none()
    if not pet:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Mascota no encontrada")
    return pet


async def _load_case(db: AsyncSession, case_id: UUID) -> LostFoundCase:
    result = await db.execute(select(LostFoundCase).options(CASE_LOAD).where(LostFoundCase.id == case_id))
    case = result.scalar_one_or_none()
    if not case:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Caso no encontrado")
    return case


def _authorize(case: LostFoundCase, user: User) -> None:
    if case.owner_id != user.id and user.role != UserRole.admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Solo el propietario del caso o un administrador puede realizar esta acción",
        )


async def _case_counts(db: AsyncSession, case_id: UUID) -> tuple[int, int]:
    sightings = await db.scalar(
        select(func.count()).select_from(Sighting).where(Sighting.case_id == case_id)
    )
    matches = await db.scalar(
        select(func.count())
        .select_from(CaseMatch)
        .where((CaseMatch.lost_case_id == case_id) | (CaseMatch.found_case_id == case_id))
    )
    return sightings or 0, matches or 0


async def _detail(db: AsyncSession, case: LostFoundCase) -> CaseDetailOut:
    sightings, matches = await _case_counts(db, case.id)
    return build_case_detail(case, sightings, matches)


async def _sightings_out(db: AsyncSession, case_id: UUID) -> list[SightingOut]:
    result = await db.execute(
        select(Sighting, User.full_name)
        .outerjoin(User, Sighting.reporter_id == User.id)
        .where(Sighting.case_id == case_id)
        .order_by(Sighting.occurred_at.desc())
    )
    return [build_sighting(s, name or "Anónimo") for s, name in result.all()]


async def _match_out(db: AsyncSession, match: CaseMatch, viewer: LostFoundCase) -> MatchOut:
    other_id = match.found_case_id if match.lost_case_id == viewer.id else match.lost_case_id
    other = await _load_case(db, other_id)
    return MatchOut(
        id=match.id,
        lost_case_id=match.lost_case_id,
        found_case_id=match.found_case_id,
        score=match.score,
        factors=json.loads(match.factors or "[]"),
        status=match.status,
        distance_km=round(
            haversine_km(viewer.latitude, viewer.longitude, other.latitude, other.longitude), 2
        ),
        candidate=build_public_case(other),
        created_at=match.created_at,
    )


# --- Mascotas ---------------------------------------------------------------


@router.get("/pets", response_model=list[PetOut])
async def list_my_pets(
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    result = await db.execute(
        select(PetProfile)
        .options(selectinload(PetProfile.photos))
        .where(PetProfile.owner_id == user.id)
        .order_by(PetProfile.created_at.desc())
    )
    return result.scalars().all()


@router.post("/pets", response_model=PetOut, status_code=status.HTTP_201_CREATED)
async def create_pet(
    data: PetCreate,
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    pet = PetProfile(
        owner_id=user.id,
        name=data.name,
        species=data.species,
        breed=data.breed,
        sex=data.sex,
        age_years=data.age_years,
        size=data.size,
        color=data.color,
        characteristics=data.characteristics,
    )
    pet.photos = [PetPhoto(url=url, position=i) for i, url in enumerate(data.photo_urls)]
    db.add(pet)
    await db.commit()
    return await _load_pet(db, pet.id)


@router.get("/pets/{pet_id}", response_model=PetOut)
async def get_pet(
    pet_id: UUID,
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    pet = await _load_pet(db, pet_id)
    if pet.owner_id != user.id and user.role != UserRole.admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Sin acceso a esta mascota")
    return pet


@router.patch("/pets/{pet_id}", response_model=PetOut)
async def update_pet(
    pet_id: UUID,
    data: PetUpdate,
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    pet = await _load_pet(db, pet_id)
    if pet.owner_id != user.id and user.role != UserRole.admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Sin acceso a esta mascota")
    for field, value in data.model_dump(exclude_unset=True, exclude={"photo_urls"}).items():
        setattr(pet, field, value)
    if data.photo_urls is not None:
        pet.photos = [PetPhoto(url=url, position=i) for i, url in enumerate(data.photo_urls)]
    await db.commit()
    return await _load_pet(db, pet.id)


@router.post("/pets/{pet_id}/photos", response_model=PetOut, status_code=status.HTTP_201_CREATED)
async def add_pet_photo(
    pet_id: UUID,
    data: PetPhotoCreate,
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    pet = await _load_pet(db, pet_id)
    if pet.owner_id != user.id and user.role != UserRole.admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Sin acceso a esta mascota")
    db.add(PetPhoto(pet_id=pet.id, url=data.url, position=data.position))
    await db.commit()
    return await _load_pet(db, pet.id)


# --- Casos ------------------------------------------------------------------


@router.post("/cases", response_model=CaseDetailOut, status_code=status.HTTP_201_CREATED)
async def create_case(
    data: CaseCreate,
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    species, breed, sex, size, color = (
        data.species,
        data.breed,
        data.sex,
        data.size,
        data.color,
    )
    if data.pet_id:
        pet = await _load_pet(db, data.pet_id)
        if pet.owner_id != user.id and user.role != UserRole.admin:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Mascota ajena")
        species = species or pet.species
        breed = breed or pet.breed
        color = color or pet.color
        if sex == PetSex.desconocido:
            sex = pet.sex
        if size == PetSize.desconocido:
            size = pet.size
        duplicate = await db.scalar(
            select(LostFoundCase).where(
                LostFoundCase.pet_id == data.pet_id,
                LostFoundCase.case_type == data.case_type,
                LostFoundCase.status.in_(
                    [CaseStatus.active, CaseStatus.searching, CaseStatus.possible_match]
                ),
            )
        )
        if duplicate:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Ya existe un caso activo de este tipo para esta mascota",
            )
    case = LostFoundCase(
        owner_id=user.id,
        pet_id=data.pet_id,
        case_type=data.case_type,
        title=data.title,
        description=data.description,
        species=species,
        breed=breed,
        sex=sex,
        size=size,
        color=color,
        latitude=data.latitude,
        longitude=data.longitude,
        privacy_radius_m=data.privacy_radius_m,
        search_radius_km=data.search_radius_km,
        last_seen_at=data.last_seen_at,
        contact_name=data.contact_name or user.full_name,
        contact_phone=data.contact_phone,
        contact_email=str(data.contact_email) if data.contact_email else user.email,
        show_contact_publicly=data.show_contact_publicly,
    )
    db.add(case)
    await db.flush()
    await log_event(
        db,
        EventType.case_created,
        case_id=case.id,
        actor_id=user.id,
        detail=f"Caso {data.case_type.value}: {data.title}",
    )
    await db.commit()
    return await _detail(db, await _load_case(db, case.id))


@router.get("/cases", response_model=list[PublicCaseOut])
async def list_cases(
    db: Annotated[AsyncSession, Depends(get_db)],
    case_type: CaseType | None = None,
    case_status: CaseStatus | None = Query(default=None, alias="status"),
    species: PetSpecies | None = None,
    active_only: bool = False,
    date_from: datetime | None = None,
    date_to: datetime | None = None,
    lat: float | None = None,
    lng: float | None = None,
    radius_km: float = Query(default=25.0, le=100.0),
    limit: int = Query(default=50, le=200),
):
    query = select(LostFoundCase).options(CASE_LOAD)
    if case_type:
        query = query.where(LostFoundCase.case_type == case_type)
    if case_status:
        query = query.where(LostFoundCase.status == case_status)
    if active_only:
        query = query.where(
            LostFoundCase.status.in_(
                [CaseStatus.active, CaseStatus.searching, CaseStatus.possible_match]
            )
        )
    if species:
        query = query.where(LostFoundCase.species == species)
    if date_from:
        query = query.where(LostFoundCase.created_at >= date_from)
    if date_to:
        query = query.where(LostFoundCase.created_at <= date_to)
    query = query.order_by(LostFoundCase.created_at.desc()).limit(limit)
    cases = (await db.execute(query)).scalars().all()
    if lat is not None and lng is not None:
        cases = [
            c for c in cases if haversine_km(lat, lng, c.latitude, c.longitude) <= radius_km
        ]
    return [build_public_case(c) for c in cases]


@router.get("/my/cases", response_model=list[PublicCaseOut])
async def my_cases(
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    result = await db.execute(
        select(LostFoundCase)
        .options(CASE_LOAD)
        .where(LostFoundCase.owner_id == user.id)
        .order_by(LostFoundCase.created_at.desc())
    )
    return [build_public_case(c) for c in result.scalars().all()]


@router.get("/cases/{case_id}", response_model=CaseDetailOut)
async def get_case(
    case_id: UUID,
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    case = await _load_case(db, case_id)
    _authorize(case, user)
    return await _detail(db, case)


@router.patch("/cases/{case_id}/status", response_model=CaseDetailOut)
async def update_case_status(
    case_id: UUID,
    data: CaseStatusUpdate,
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    case = await _load_case(db, case_id)
    _authorize(case, user)
    await change_status(db, case, data.status, user)
    await db.commit()
    return await _detail(db, await _load_case(db, case_id))


@router.get("/cases/{case_id}/sightings", response_model=list[SightingOut])
async def list_sightings(
    case_id: UUID,
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    case = await _load_case(db, case_id)
    _authorize(case, user)
    return await _sightings_out(db, case_id)


@router.post("/cases/{case_id}/sightings", response_model=SightingOut, status_code=status.HTTP_201_CREATED)
async def create_sighting(
    case_id: UUID,
    data: SightingCreate,
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    case = await _load_case(db, case_id)
    sighting = await add_sighting(db, case, user, data)
    await db.commit()
    await db.refresh(sighting)
    return build_sighting(sighting, user.full_name)


@router.get("/cases/{case_id}/timeline", response_model=list[EventOut])
async def case_timeline(
    case_id: UUID,
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    case = await _load_case(db, case_id)
    _authorize(case, user)
    result = await db.execute(
        select(EventLog).where(EventLog.case_id == case_id).order_by(EventLog.created_at.desc())
    )
    return result.scalars().all()


@router.get("/cases/{case_id}/map", response_model=CaseMapOut)
async def case_map(
    case_id: UUID,
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    case = await _load_case(db, case_id)
    _authorize(case, user)
    return CaseMapOut(
        case_id=case.id,
        latitude=case.latitude,
        longitude=case.longitude,
        search_radius_km=case.search_radius_km,
        sightings=await _sightings_out(db, case_id),
    )


@router.get("/cases/{case_id}/matches", response_model=list[MatchOut])
async def list_matches(
    case_id: UUID,
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    case = await _load_case(db, case_id)
    _authorize(case, user)
    result = await db.execute(
        select(CaseMatch)
        .where((CaseMatch.lost_case_id == case_id) | (CaseMatch.found_case_id == case_id))
        .order_by(CaseMatch.score.desc())
    )
    return [await _match_out(db, m, case) for m in result.scalars().all()]


@router.post("/cases/{case_id}/matches/run", response_model=list[MatchOut])
async def trigger_matching(
    case_id: UUID,
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    case = await _load_case(db, case_id)
    _authorize(case, user)
    await run_matching(db, case)
    await db.commit()
    case = await _load_case(db, case_id)
    result = await db.execute(
        select(CaseMatch)
        .where((CaseMatch.lost_case_id == case_id) | (CaseMatch.found_case_id == case_id))
        .order_by(CaseMatch.score.desc())
    )
    return [await _match_out(db, m, case) for m in result.scalars().all()]


@router.patch("/matches/{match_id}", response_model=MatchOut)
async def update_match(
    match_id: UUID,
    data: MatchStatusUpdate,
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    if data.status == MatchStatus.suggested:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Estado de coincidencia inválido"
        )
    result = await db.execute(select(CaseMatch).where(CaseMatch.id == match_id))
    match = result.scalar_one_or_none()
    if not match:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Coincidencia no encontrada")

    lost = await _load_case(db, match.lost_case_id)
    found = await _load_case(db, match.found_case_id)
    if user.id == lost.owner_id:
        viewer = lost
    elif user.id == found.owner_id:
        viewer = found
    elif user.role == UserRole.admin:
        viewer = lost
    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Sin acceso a esta coincidencia"
        )

    match.status = data.status
    event = (
        EventType.match_confirmed if data.status == MatchStatus.confirmed else EventType.match_dismissed
    )
    await log_event(
        db, event, case_id=viewer.id, actor_id=user.id, detail=f"Coincidencia {data.status.value}"
    )
    await db.commit()
    return await _match_out(db, match, viewer)


@router.get("/notifications", response_model=list[NotificationOut])
async def list_notifications(
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    result = await db.execute(
        select(Notification)
        .where(Notification.user_id == user.id)
        .order_by(Notification.created_at.desc())
        .limit(100)
    )
    return result.scalars().all()


@router.patch("/notifications/{notification_id}/read", response_model=NotificationOut)
async def mark_notification_read(
    notification_id: UUID,
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    result = await db.execute(
        select(Notification).where(
            Notification.id == notification_id, Notification.user_id == user.id
        )
    )
    notification = result.scalar_one_or_none()
    if not notification:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notificación no encontrada")
    notification.is_read = True
    await db.commit()
    await db.refresh(notification)
    return notification


# --- Público ----------------------------------------------------------------


@router.get("/public/cases/{token}", response_model=PublicCaseOut)
async def public_case(token: UUID, db: Annotated[AsyncSession, Depends(get_db)]):
    result = await db.execute(
        select(LostFoundCase).options(CASE_LOAD).where(LostFoundCase.public_token == token)
    )
    case = result.scalar_one_or_none()
    if not case:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Caso no encontrado")
    return build_public_case(case)


@router.get("/public/cases/{token}/poster", response_class=HTMLResponse)
async def public_case_poster(token: UUID, db: Annotated[AsyncSession, Depends(get_db)]):
    import html

    result = await db.execute(
        select(LostFoundCase).options(CASE_LOAD).where(LostFoundCase.public_token == token)
    )
    case = result.scalar_one_or_none()
    if not case:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Caso no encontrado")

    public = build_public_case(case)
    url = f"{settings.public_web_url}/cases/{token}"

    qr_svg = ""
    try:
        import qrcode
        import qrcode.image.svg

        qr_svg = qrcode.make(url, image_factory=qrcode.image.svg.SvgPathImage).to_string().decode()
    except Exception:  # pragma: no cover - depende de dependencia opcional
        qr_svg = f'<a href="{url}">{url}</a>'

    color = "#dc2626" if case.case_type == CaseType.lost else "#16a34a"
    label = {"lost": "PERDIDO", "found": "ENCONTRADO", "rescue": "RESCATE"}[case.case_type.value]
    esc = html.escape
    photo = (
        f'<img src="{esc(public.photo_url)}" alt="mascota" />'
        if public.photo_url
        else '<div class="placeholder">🐾</div>'
    )
    contact = " · ".join(
        x for x in [public.contact_name, public.contact_phone] if x
    ) or "Contacto por la plataforma"

    return HTMLResponse(
        f"""<!doctype html>
<html lang="es"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>{esc(label)}: {esc(public.title)}</title>
<style>
  body {{ font-family: system-ui, sans-serif; margin: 0; padding: 24px; background: #f1f5f9; }}
  .poster {{ max-width: 480px; margin: 0 auto; background: #fff; border-radius: 16px;
    overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,.12); }}
  .banner {{ background: {color}; color: #fff; padding: 16px; text-align: center; font-size: 24px;
    font-weight: 800; letter-spacing: 2px; }}
  img {{ width: 100%; height: 260px; object-fit: cover; display: block; }}
  .placeholder {{ height: 200px; display: flex; align-items: center; justify-content: center;
    font-size: 64px; background: #e2e8f0; }}
  .body {{ padding: 20px; }}
  h1 {{ margin: 0 0 8px; font-size: 22px; }}
  p {{ color: #334155; line-height: 1.5; }}
  .meta {{ font-size: 13px; color: #64748b; margin-top: 8px; }}
  .contact {{ margin-top: 16px; font-weight: 600; }}
  .qr {{ display: flex; justify-content: center; padding: 16px; border-top: 1px solid #e2e8f0; }}
  .qr svg {{ width: 140px; height: 140px; }}
</style></head>
<body>
  <div class="poster">
    <div class="banner">{esc(label)}</div>
    {photo}
    <div class="body">
      <h1>{esc(public.title)}</h1>
      <p>{esc(public.description)}</p>
      <div class="meta">Especie: {esc(public.species.value if public.species else 'no indicada')}
        · Zona radio {public.search_radius_km:g} km</div>
      <div class="contact">📞 {esc(contact)}</div>
    </div>
    <div class="qr">{qr_svg}</div>
  </div>
</body></html>"""
    )

