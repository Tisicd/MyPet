from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import get_current_user
from app.database import get_db
from app.models import Business, BusinessCategory, User, UserRole
from app.schemas import BusinessCreate, BusinessOut

router = APIRouter(prefix="/businesses", tags=["Negocios"])


@router.get("", response_model=list[BusinessOut])
async def list_businesses(
    db: Annotated[AsyncSession, Depends(get_db)],
    category: BusinessCategory | None = None,
    verified_only: bool = False,
    limit: int = Query(default=50, le=100),
):
    query = select(Business)
    if category:
        query = query.where(Business.category == category)
    if verified_only:
        query = query.where(Business.verified.is_(True))
    result = await db.execute(query.limit(limit))
    return result.scalars().all()


@router.get("/{business_id}", response_model=BusinessOut)
async def get_business(business_id: UUID, db: Annotated[AsyncSession, Depends(get_db)]):
    result = await db.execute(select(Business).where(Business.id == business_id))
    business = result.scalar_one_or_none()
    if not business:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Negocio no encontrado")
    return business


@router.post("", response_model=BusinessOut, status_code=status.HTTP_201_CREATED)
async def create_business(
    data: BusinessCreate,
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    if user.role not in (UserRole.business, UserRole.admin):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Solo cuentas de negocio pueden registrar establecimientos",
        )
    business = Business(owner_id=user.id, **data.model_dump())
    db.add(business)
    await db.commit()
    await db.refresh(business)
    return business
