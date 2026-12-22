from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import require_admin
from app.database import get_db
from app.models import (
    AnimalReport,
    Business,
    CaseMatch,
    CaseStatus,
    LostFoundCase,
    Notification,
    Post,
    ReportStatus,
    Sighting,
    User,
)
from app.schemas import BusinessOut, LostFoundStats, UserOut

router = APIRouter(prefix="/admin", tags=["Administración"])


@router.get("/users", response_model=list[UserOut])
async def list_users(
    _: Annotated[User, Depends(require_admin)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    result = await db.execute(select(User).order_by(User.created_at.desc()).limit(100))
    return result.scalars().all()


@router.get("/businesses/pending", response_model=list[BusinessOut])
async def pending_businesses(
    _: Annotated[User, Depends(require_admin)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    result = await db.execute(select(Business).where(Business.verified.is_(False)))
    return result.scalars().all()


@router.patch("/businesses/{business_id}/verify", response_model=BusinessOut)
async def verify_business(
    business_id: str,
    _: Annotated[User, Depends(require_admin)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    from uuid import UUID

    result = await db.execute(select(Business).where(Business.id == UUID(business_id)))
    business = result.scalar_one_or_none()
    if business:
        business.verified = True
        await db.commit()
        await db.refresh(business)
    return business


@router.get("/stats")
async def admin_stats(
    _: Annotated[User, Depends(require_admin)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    users = await db.scalar(select(func.count()).select_from(User))
    businesses = await db.scalar(select(func.count()).select_from(Business))
    posts = await db.scalar(select(func.count()).select_from(Post))
    reports = await db.scalar(
        select(func.count()).select_from(AnimalReport).where(AnimalReport.status == ReportStatus.open)
    )
    return {"users": users, "businesses": businesses, "posts": posts, "open_reports": reports}


@router.get("/lostfound/stats", response_model=LostFoundStats)
async def lostfound_stats(
    _: Annotated[User, Depends(require_admin)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    total = await db.scalar(select(func.count()).select_from(LostFoundCase)) or 0
    active = (
        await db.scalar(
            select(func.count())
            .select_from(LostFoundCase)
            .where(
                LostFoundCase.status.in_(
                    [CaseStatus.active, CaseStatus.searching, CaseStatus.possible_match]
                )
            )
        )
        or 0
    )
    recovered = (
        await db.scalar(
            select(func.count())
            .select_from(LostFoundCase)
            .where(LostFoundCase.status == CaseStatus.recovered)
        )
        or 0
    )
    sightings = await db.scalar(select(func.count()).select_from(Sighting)) or 0
    matches = await db.scalar(select(func.count()).select_from(CaseMatch)) or 0
    pending = (
        await db.scalar(
            select(func.count()).select_from(Notification).where(Notification.is_read.is_(False))
        )
        or 0
    )
    return LostFoundStats(
        total_cases=total,
        active_cases=active,
        recovered_cases=recovered,
        sightings=sightings,
        matches=matches,
        pending_notifications=pending,
    )
