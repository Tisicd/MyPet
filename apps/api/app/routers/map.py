from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import Business, CaseStatus, LostFoundCase
from app.schemas import MapPointOut
from app.services import blur_coordinates

router = APIRouter(prefix="/map", tags=["Mapa"])


@router.get("/points", response_model=list[MapPointOut])
async def map_points(
    db: Annotated[AsyncSession, Depends(get_db)],
    lat: float | None = None,
    lng: float | None = None,
    radius_km: float = Query(default=10.0, le=50.0),
):
    result = await db.execute(select(Business))
    businesses = result.scalars().all()
    points: list[MapPointOut] = []
    for b in businesses:
        if lat is not None and lng is not None:
            dist = ((b.latitude - lat) ** 2 + (b.longitude - lng) ** 2) ** 0.5
            if dist > radius_km * 0.01:
                continue
        points.append(
            MapPointOut(
                id=b.id,
                type="business",
                name=b.name,
                latitude=b.latitude,
                longitude=b.longitude,
                category=b.category,
            )
        )
    return points


@router.get("/lostfound", response_model=list[MapPointOut])
async def lostfound_points(db: Annotated[AsyncSession, Depends(get_db)]):
    result = await db.execute(
        select(LostFoundCase).where(
            LostFoundCase.status.in_(
                [CaseStatus.active, CaseStatus.searching, CaseStatus.possible_match]
            )
        )
    )
    points: list[MapPointOut] = []
    for case in result.scalars().all():
        lat, lng = blur_coordinates(case.latitude, case.longitude, case.privacy_radius_m)
        points.append(
            MapPointOut(
                id=case.id,
                type=case.case_type.value,
                name=case.title,
                latitude=lat,
                longitude=lng,
                category=None,
            )
        )
    return points
