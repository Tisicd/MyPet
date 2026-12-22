import uuid
from datetime import UTC, datetime, timedelta

from pydantic import BaseModel, EmailStr, Field, field_validator

from app.models import (
    BadgeLevel,
    BusinessCategory,
    CaseStatus,
    CaseType,
    EventType,
    MatchStatus,
    NotificationType,
    PetSex,
    PetSize,
    PetSpecies,
    ReportStatus,
    UserRole,
)


class UserRegister(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)
    full_name: str = Field(min_length=2)
    role: UserRole = UserRole.user


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserOut(BaseModel):
    id: uuid.UUID
    email: str
    full_name: str
    role: UserRole
    avatar_url: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


class BusinessCreate(BaseModel):
    name: str
    description: str = ""
    category: BusinessCategory
    address: str
    latitude: float
    longitude: float
    phone: str | None = None
    website: str | None = None


class BusinessOut(BaseModel):
    id: uuid.UUID
    owner_id: uuid.UUID
    name: str
    description: str
    category: BusinessCategory
    address: str
    latitude: float
    longitude: float
    phone: str | None
    website: str | None
    badge_level: BadgeLevel
    verified: bool
    rating: float
    review_count: int

    model_config = {"from_attributes": True}


class PostCreate(BaseModel):
    content: str = Field(min_length=1, max_length=2000)
    image_url: str | None = None


class PostOut(BaseModel):
    id: uuid.UUID
    author_id: uuid.UUID
    author_name: str = ""
    content: str
    image_url: str | None
    likes_count: int
    comments_count: int
    created_at: datetime

    model_config = {"from_attributes": True}


class CampaignOut(BaseModel):
    id: uuid.UUID
    title: str
    description: str
    goal_amount: float | None
    raised_amount: float
    image_url: str | None
    active: bool
    start_date: datetime
    end_date: datetime | None

    model_config = {"from_attributes": True}


class ReportCreate(BaseModel):
    description: str = Field(min_length=10)
    latitude: float
    longitude: float


class ReportOut(BaseModel):
    id: uuid.UUID
    reporter_id: uuid.UUID
    description: str
    latitude: float
    longitude: float
    status: ReportStatus
    created_at: datetime

    model_config = {"from_attributes": True}


class MapPointOut(BaseModel):
    id: uuid.UUID
    type: str
    name: str
    latitude: float
    longitude: float
    category: BusinessCategory | None = None


class AnalyticsOverview(BaseModel):
    total_users: int
    total_businesses: int
    verified_businesses: int
    total_posts: int
    active_campaigns: int
    open_reports: int
    active_lost_found: int = 0
    recovered_lost_found: int = 0
    sightings: int = 0


class PetCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    species: PetSpecies
    breed: str | None = Field(default=None, max_length=120)
    sex: PetSex = PetSex.desconocido
    age_years: float | None = Field(default=None, ge=0, le=60)
    size: PetSize = PetSize.desconocido
    color: str = Field(default="", max_length=120)
    characteristics: str = Field(default="", max_length=2000)
    photo_urls: list[str] = Field(default_factory=list, max_length=10)


class PetUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    species: PetSpecies | None = None
    breed: str | None = Field(default=None, max_length=120)
    sex: PetSex | None = None
    age_years: float | None = Field(default=None, ge=0, le=60)
    size: PetSize | None = None
    color: str | None = Field(default=None, max_length=120)
    characteristics: str | None = Field(default=None, max_length=2000)
    photo_urls: list[str] | None = Field(default=None, max_length=10)


class PetPhotoOut(BaseModel):
    id: uuid.UUID
    url: str
    position: int

    model_config = {"from_attributes": True}


class PetPhotoCreate(BaseModel):
    url: str = Field(min_length=1, max_length=512)
    position: int = 0


class PetOut(BaseModel):
    id: uuid.UUID
    owner_id: uuid.UUID
    name: str
    species: PetSpecies
    breed: str | None
    sex: PetSex
    age_years: float | None
    size: PetSize
    color: str
    characteristics: str
    photos: list[PetPhotoOut] = []
    created_at: datetime

    model_config = {"from_attributes": True}


class SightingCreate(BaseModel):
    description: str = Field(default="", max_length=2000)
    latitude: float
    longitude: float
    occurred_at: datetime | None = None
    photo_url: str | None = None

    @field_validator("latitude")
    @classmethod
    def _lat(cls, v: float) -> float:
        if not -90 <= v <= 90:
            raise ValueError("latitude fuera de rango")
        return v

    @field_validator("longitude")
    @classmethod
    def _lng(cls, v: float) -> float:
        if not -180 <= v <= 180:
            raise ValueError("longitude fuera de rango")
        return v

    @field_validator("occurred_at")
    @classmethod
    def _not_future(cls, v: datetime | None) -> datetime | None:
        if v is not None and v > datetime.now(UTC) + timedelta(minutes=5):
            raise ValueError("occurred_at no puede estar en el futuro")
        return v


class SightingOut(BaseModel):
    id: uuid.UUID
    case_id: uuid.UUID
    reporter_id: uuid.UUID | None
    reporter_name: str = ""
    description: str
    photo_url: str | None
    latitude: float
    longitude: float
    occurred_at: datetime
    created_at: datetime

    model_config = {"from_attributes": True}


class CaseCreate(BaseModel):
    case_type: CaseType
    title: str = Field(min_length=3, max_length=200)
    description: str = Field(default="", max_length=4000)
    pet_id: uuid.UUID | None = None
    species: PetSpecies | None = None
    breed: str | None = Field(default=None, max_length=120)
    sex: PetSex = PetSex.desconocido
    size: PetSize = PetSize.desconocido
    color: str = Field(default="", max_length=120)
    latitude: float
    longitude: float
    privacy_radius_m: int = Field(default=300, ge=0, le=5000)
    search_radius_km: float = Field(default=5.0, ge=0.5, le=50.0)
    last_seen_at: datetime | None = None
    contact_name: str | None = Field(default=None, max_length=120)
    contact_phone: str | None = Field(default=None, max_length=50)
    contact_email: EmailStr | None = None
    show_contact_publicly: bool = True

    @field_validator("latitude")
    @classmethod
    def _lat(cls, v: float) -> float:
        if not -90 <= v <= 90:
            raise ValueError("latitude fuera de rango")
        return v

    @field_validator("longitude")
    @classmethod
    def _lng(cls, v: float) -> float:
        if not -180 <= v <= 180:
            raise ValueError("longitude fuera de rango")
        return v

    @field_validator("last_seen_at")
    @classmethod
    def _not_future(cls, v: datetime | None) -> datetime | None:
        if v is not None and v > datetime.now(UTC) + timedelta(minutes=5):
            raise ValueError("last_seen_at no puede estar en el futuro")
        return v


class CaseStatusUpdate(BaseModel):
    status: CaseStatus


class PublicCaseOut(BaseModel):
    id: uuid.UUID
    public_token: uuid.UUID
    case_type: CaseType
    status: CaseStatus
    title: str
    description: str
    species: PetSpecies | None
    latitude: float
    longitude: float
    search_radius_km: float
    last_seen_at: datetime | None
    contact_name: str | None
    contact_phone: str | None
    photo_url: str | None = None
    created_at: datetime
    updated_at: datetime
    recovered_at: datetime | None


class CaseDetailOut(PublicCaseOut):
    owner_id: uuid.UUID
    pet_id: uuid.UUID | None
    exact_latitude: float
    exact_longitude: float
    contact_email: str | None
    pet: PetOut | None = None
    sightings_count: int = 0
    matches_count: int = 0


class MatchOut(BaseModel):
    id: uuid.UUID
    lost_case_id: uuid.UUID
    found_case_id: uuid.UUID
    score: float
    factors: list[str]
    status: MatchStatus
    distance_km: float | None = None
    candidate: PublicCaseOut | None = None
    created_at: datetime


class MatchStatusUpdate(BaseModel):
    status: MatchStatus


class EventOut(BaseModel):
    id: uuid.UUID
    case_id: uuid.UUID | None
    actor_id: uuid.UUID | None
    event_type: EventType
    detail: str
    created_at: datetime

    model_config = {"from_attributes": True}


class NotificationOut(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    case_id: uuid.UUID | None
    type: NotificationType
    title: str
    body: str
    is_read: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class CaseMapOut(BaseModel):
    case_id: uuid.UUID
    latitude: float
    longitude: float
    search_radius_km: float
    sightings: list[SightingOut]


class LostFoundStats(BaseModel):
    total_cases: int
    active_cases: int
    recovered_cases: int
    sightings: int
    matches: int
    pending_notifications: int
