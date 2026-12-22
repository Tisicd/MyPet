from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import (
    AnimalReport,
    Business,
    Campaign,
    CaseStatus,
    LostFoundCase,
    Post,
    ReportStatus,
    Sighting,
    User,
)
from app.schemas import AnalyticsOverview

router = APIRouter(prefix="/analytics", tags=["Analítica"])


@router.get("/overview", response_model=AnalyticsOverview)
async def overview(db: Annotated[AsyncSession, Depends(get_db)]):
    total_users = await db.scalar(select(func.count()).select_from(User)) or 0
    total_businesses = await db.scalar(select(func.count()).select_from(Business)) or 0
    verified = await db.scalar(select(func.count()).select_from(Business).where(Business.verified.is_(True))) or 0
    total_posts = await db.scalar(select(func.count()).select_from(Post)) or 0
    active_campaigns = await db.scalar(select(func.count()).select_from(Campaign).where(Campaign.active.is_(True))) or 0
    open_reports = (
        await db.scalar(
            select(func.count()).select_from(AnimalReport).where(AnimalReport.status == ReportStatus.open)
        )
        or 0
    )
    active_lost_found = (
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
    recovered_lost_found = (
        await db.scalar(
            select(func.count())
            .select_from(LostFoundCase)
            .where(LostFoundCase.status == CaseStatus.recovered)
        )
        or 0
    )
    sightings = await db.scalar(select(func.count()).select_from(Sighting)) or 0
    return AnalyticsOverview(
        total_users=total_users,
        total_businesses=total_businesses,
        verified_businesses=verified,
        total_posts=total_posts,
        active_campaigns=active_campaigns,
        open_reports=open_reports,
        active_lost_found=active_lost_found,
        recovered_lost_found=recovered_lost_found,
        sightings=sightings,
    )
