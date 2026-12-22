import enum
import uuid
from datetime import datetime

from sqlalchemy import (
    Boolean,
    DateTime,
    Enum,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class UserRole(str, enum.Enum):
    user = "user"
    business = "business"
    admin = "admin"


class BusinessCategory(str, enum.Enum):
    veterinaria = "veterinaria"
    tienda = "tienda"
    restaurante = "restaurante"
    hotel = "hotel"
    parque = "parque"
    grooming = "grooming"
    otro = "otro"


class BadgeLevel(str, enum.Enum):
    bronze = "bronze"
    silver = "silver"
    gold = "gold"
    platinum = "platinum"


class ReportStatus(str, enum.Enum):
    open = "open"
    in_progress = "in_progress"
    resolved = "resolved"


class PetSpecies(str, enum.Enum):
    perro = "perro"
    gato = "gato"
    ave = "ave"
    conejo = "conejo"
    otro = "otro"


class PetSex(str, enum.Enum):
    macho = "macho"
    hembra = "hembra"
    desconocido = "desconocido"


class PetSize(str, enum.Enum):
    pequeno = "pequeno"
    mediano = "mediano"
    grande = "grande"
    desconocido = "desconocido"


class CaseType(str, enum.Enum):
    lost = "lost"
    found = "found"
    rescue = "rescue"


class CaseStatus(str, enum.Enum):
    active = "active"
    searching = "searching"
    possible_match = "possible_match"
    recovered = "recovered"
    closed = "closed"


class MatchStatus(str, enum.Enum):
    suggested = "suggested"
    confirmed = "confirmed"
    dismissed = "dismissed"


class EventType(str, enum.Enum):
    case_created = "case_created"
    status_changed = "status_changed"
    sighting_added = "sighting_added"
    match_found = "match_found"
    match_confirmed = "match_confirmed"
    match_dismissed = "match_dismissed"
    recovered = "recovered"
    closed = "closed"
    note_added = "note_added"


class NotificationType(str, enum.Enum):
    match = "match"
    sighting = "sighting"
    case_update = "case_update"


class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    hashed_password: Mapped[str] = mapped_column(String(255))
    full_name: Mapped[str] = mapped_column(String(255))
    role: Mapped[UserRole] = mapped_column(Enum(UserRole), default=UserRole.user)
    avatar_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    businesses: Mapped[list["Business"]] = relationship(back_populates="owner")
    posts: Mapped[list["Post"]] = relationship(back_populates="author")


class Business(Base):
    __tablename__ = "businesses"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    owner_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"))
    name: Mapped[str] = mapped_column(String(255))
    description: Mapped[str] = mapped_column(Text, default="")
    category: Mapped[BusinessCategory] = mapped_column(Enum(BusinessCategory))
    address: Mapped[str] = mapped_column(String(512))
    latitude: Mapped[float] = mapped_column(Float)
    longitude: Mapped[float] = mapped_column(Float)
    phone: Mapped[str | None] = mapped_column(String(50), nullable=True)
    website: Mapped[str | None] = mapped_column(String(512), nullable=True)
    image_urls: Mapped[str] = mapped_column(Text, default="[]")
    badge_level: Mapped[BadgeLevel] = mapped_column(Enum(BadgeLevel), default=BadgeLevel.bronze)
    verified: Mapped[bool] = mapped_column(Boolean, default=False)
    rating: Mapped[float] = mapped_column(Float, default=0.0)
    review_count: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    owner: Mapped["User"] = relationship(back_populates="businesses")


class Post(Base):
    __tablename__ = "posts"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    author_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"))
    content: Mapped[str] = mapped_column(Text)
    image_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    likes_count: Mapped[int] = mapped_column(Integer, default=0)
    comments_count: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    author: Mapped["User"] = relationship(back_populates="posts")


class Campaign(Base):
    __tablename__ = "campaigns"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    title: Mapped[str] = mapped_column(String(255))
    description: Mapped[str] = mapped_column(Text)
    goal_amount: Mapped[float | None] = mapped_column(Float, nullable=True)
    raised_amount: Mapped[float] = mapped_column(Float, default=0.0)
    image_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    start_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    end_date: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class AnimalReport(Base):
    __tablename__ = "animal_reports"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    reporter_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"))
    description: Mapped[str] = mapped_column(Text)
    latitude: Mapped[float] = mapped_column(Float)
    longitude: Mapped[float] = mapped_column(Float)
    status: Mapped[ReportStatus] = mapped_column(Enum(ReportStatus), default=ReportStatus.open)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class PetProfile(Base):
    __tablename__ = "pet_profiles"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    owner_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"), index=True)
    name: Mapped[str] = mapped_column(String(120))
    species: Mapped[PetSpecies] = mapped_column(Enum(PetSpecies))
    breed: Mapped[str | None] = mapped_column(String(120), nullable=True)
    sex: Mapped[PetSex] = mapped_column(Enum(PetSex), default=PetSex.desconocido)
    age_years: Mapped[float | None] = mapped_column(Float, nullable=True)
    size: Mapped[PetSize] = mapped_column(Enum(PetSize), default=PetSize.desconocido)
    color: Mapped[str] = mapped_column(String(120), default="")
    characteristics: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    photos: Mapped[list["PetPhoto"]] = relationship(
        back_populates="pet", cascade="all, delete-orphan", order_by="PetPhoto.position"
    )
    cases: Mapped[list["LostFoundCase"]] = relationship(back_populates="pet")


class PetPhoto(Base):
    __tablename__ = "pet_photos"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    pet_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("pet_profiles.id"), index=True)
    url: Mapped[str] = mapped_column(String(512))
    position: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    pet: Mapped["PetProfile"] = relationship(back_populates="photos")


class LostFoundCase(Base):
    __tablename__ = "lost_found_cases"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    owner_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"), index=True)
    pet_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("pet_profiles.id"), nullable=True
    )
    case_type: Mapped[CaseType] = mapped_column(Enum(CaseType))
    status: Mapped[CaseStatus] = mapped_column(Enum(CaseStatus), default=CaseStatus.active)
    title: Mapped[str] = mapped_column(String(200))
    description: Mapped[str] = mapped_column(Text, default="")
    species: Mapped[PetSpecies | None] = mapped_column(Enum(PetSpecies), nullable=True)
    breed: Mapped[str | None] = mapped_column(String(120), nullable=True)
    sex: Mapped[PetSex] = mapped_column(Enum(PetSex), default=PetSex.desconocido)
    size: Mapped[PetSize] = mapped_column(Enum(PetSize), default=PetSize.desconocido)
    color: Mapped[str] = mapped_column(String(120), default="")
    latitude: Mapped[float] = mapped_column(Float)
    longitude: Mapped[float] = mapped_column(Float)
    privacy_radius_m: Mapped[int] = mapped_column(Integer, default=300)
    search_radius_km: Mapped[float] = mapped_column(Float, default=5.0)
    last_seen_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    contact_name: Mapped[str | None] = mapped_column(String(120), nullable=True)
    contact_phone: Mapped[str | None] = mapped_column(String(50), nullable=True)
    contact_email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    show_contact_publicly: Mapped[bool] = mapped_column(Boolean, default=True)
    public_token: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), unique=True, default=uuid.uuid4)
    recovered_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    pet: Mapped["PetProfile | None"] = relationship(back_populates="cases")
    owner: Mapped["User"] = relationship()
    sightings: Mapped[list["Sighting"]] = relationship(
        back_populates="case", cascade="all, delete-orphan"
    )


class Sighting(Base):
    __tablename__ = "sightings"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    case_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("lost_found_cases.id"), index=True
    )
    reporter_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id"), nullable=True
    )
    description: Mapped[str] = mapped_column(Text, default="")
    photo_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    latitude: Mapped[float] = mapped_column(Float)
    longitude: Mapped[float] = mapped_column(Float)
    occurred_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    case: Mapped["LostFoundCase"] = relationship(back_populates="sightings")
    reporter: Mapped["User | None"] = relationship()


class CaseMatch(Base):
    __tablename__ = "case_matches"
    __table_args__ = (UniqueConstraint("lost_case_id", "found_case_id", name="uq_case_match_pair"),)

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    lost_case_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("lost_found_cases.id"), index=True
    )
    found_case_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("lost_found_cases.id"), index=True
    )
    score: Mapped[float] = mapped_column(Float)
    factors: Mapped[str] = mapped_column(Text, default="[]")
    status: Mapped[MatchStatus] = mapped_column(Enum(MatchStatus), default=MatchStatus.suggested)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class EventLog(Base):
    __tablename__ = "event_logs"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    case_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("lost_found_cases.id"), nullable=True, index=True
    )
    actor_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id"), nullable=True
    )
    event_type: Mapped[EventType] = mapped_column(Enum(EventType))
    detail: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Notification(Base):
    __tablename__ = "notifications"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"), index=True)
    case_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("lost_found_cases.id"), nullable=True
    )
    type: Mapped[NotificationType] = mapped_column(Enum(NotificationType))
    title: Mapped[str] = mapped_column(String(200))
    body: Mapped[str] = mapped_column(Text, default="")
    is_read: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
