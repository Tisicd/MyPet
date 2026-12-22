from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import get_current_user
from app.database import get_db
from app.models import AnimalReport, Campaign, Post, User
from app.schemas import CampaignOut, PostCreate, PostOut, ReportCreate, ReportOut

router = APIRouter(prefix="/community", tags=["Comunidad"])


@router.get("/posts", response_model=list[PostOut])
async def list_posts(db: Annotated[AsyncSession, Depends(get_db)], limit: int = 30):
    result = await db.execute(
        select(Post, User.full_name)
        .join(User, Post.author_id == User.id)
        .order_by(Post.created_at.desc())
        .limit(limit)
    )
    posts = []
    for post, author_name in result.all():
        out = PostOut.model_validate(post)
        out.author_name = author_name
        posts.append(out)
    return posts


@router.post("/posts", response_model=PostOut, status_code=status.HTTP_201_CREATED)
async def create_post(
    data: PostCreate,
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    post = Post(author_id=user.id, content=data.content, image_url=data.image_url)
    db.add(post)
    await db.commit()
    await db.refresh(post)
    out = PostOut.model_validate(post)
    out.author_name = user.full_name
    return out


@router.get("/campaigns", response_model=list[CampaignOut])
async def list_campaigns(db: Annotated[AsyncSession, Depends(get_db)]):
    result = await db.execute(select(Campaign).where(Campaign.active.is_(True)).order_by(Campaign.start_date.desc()))
    return result.scalars().all()


@router.get("/reports", response_model=list[ReportOut])
async def list_reports(db: Annotated[AsyncSession, Depends(get_db)]):
    result = await db.execute(select(AnimalReport).order_by(AnimalReport.created_at.desc()).limit(50))
    return result.scalars().all()


@router.post("/reports", response_model=ReportOut, status_code=status.HTTP_201_CREATED)
async def create_report(
    data: ReportCreate,
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    report = AnimalReport(reporter_id=user.id, **data.model_dump())
    db.add(report)
    await db.commit()
    await db.refresh(report)
    return report
