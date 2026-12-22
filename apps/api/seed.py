"""Datos de demostración para desarrollo local."""
import asyncio

from sqlalchemy import select

from app.auth import hash_password
from app.database import async_session, engine, Base
from app.models import (
    AnimalReport,
    BadgeLevel,
    Business,
    BusinessCategory,
    Campaign,
    CaseType,
    LostFoundCase,
    PetProfile,
    PetSex,
    PetSize,
    PetSpecies,
    Post,
    User,
    UserRole,
)


async def seed():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with async_session() as db:
        if (await db.execute(select(User).limit(1))).scalar_one_or_none():
            print("Base de datos ya tiene datos. Omitiendo seed.")
            return

        admin = User(
            email="admin@citypet.local",
            hashed_password=hash_password("admin12345"),
            full_name="Admin Argnix",
            role=UserRole.admin,
        )
        user = User(
            email="usuario@citypet.local",
            hashed_password=hash_password("usuario123"),
            full_name="María García",
            role=UserRole.user,
        )
        biz_owner = User(
            email="negocio@citypet.local",
            hashed_password=hash_password("negocio123"),
            full_name="Pet Shop Central",
            role=UserRole.business,
        )
        db.add_all([admin, user, biz_owner])
        await db.flush()

        businesses = [
            Business(
                owner_id=biz_owner.id,
                name="Veterinaria Huellas",
                description="Atención integral para mascotas. Emergencias 24h.",
                category=BusinessCategory.veterinaria,
                address="Av. Principal 123",
                latitude=19.4326,
                longitude=-99.1332,
                badge_level=BadgeLevel.gold,
                verified=True,
                rating=4.8,
                review_count=124,
            ),
            Business(
                owner_id=biz_owner.id,
                name="Café Patitas",
                description="Cafetería pet-friendly con terraza y menú para perros.",
                category=BusinessCategory.restaurante,
                address="Calle Reforma 456",
                latitude=19.4280,
                longitude=-99.1400,
                badge_level=BadgeLevel.silver,
                verified=True,
                rating=4.5,
                review_count=89,
            ),
            Business(
                owner_id=biz_owner.id,
                name="Parque Canino Central",
                description="Área verde con zona de juegos y fuente para mascotas.",
                category=BusinessCategory.parque,
                address="Bosque Urbano s/n",
                latitude=19.4350,
                longitude=-99.1280,
                badge_level=BadgeLevel.platinum,
                verified=True,
                rating=4.9,
                review_count=210,
            ),
        ]
        db.add_all(businesses)

        posts = [
            Post(
                author_id=user.id,
                content="¡Encontré un lugar increíble para pasear con mi labrador!",
                likes_count=24,
            ),
            Post(
                author_id=user.id,
                content="¿Alguien conoce veterinaria de confianza cerca del centro?",
                likes_count=8,
            ),
        ]
        db.add_all(posts)

        campaigns = [
            Campaign(
                title="Esterilización gratuita — Zona Norte",
                description="Campaña de impacto social para reducir población callejera.",
                goal_amount=50000,
                raised_amount=32500,
                active=True,
            ),
            Campaign(
                title="Comederos comunitarios",
                description="Instalación de 10 comederos en puntos estratégicos de la ciudad.",
                goal_amount=15000,
                raised_amount=15000,
                active=False,
            ),
        ]
        db.add_all(campaigns)

        db.add(
            AnimalReport(
                reporter_id=user.id,
                description="Perro sin collar cerca del mercado, parece desorientado.",
                latitude=19.4310,
                longitude=-99.1350,
            )
        )

        pet = PetProfile(
            owner_id=user.id,
            name="Nube",
            species=PetSpecies.perro,
            breed="Husky",
            sex=PetSex.hembra,
            age_years=3,
            size=PetSize.mediano,
            color="blanco y gris",
            characteristics="Ojos azules, muy sociable, microchip",
        )
        db.add(pet)
        await db.flush()
        db.add(
            LostFoundCase(
                owner_id=user.id,
                pet_id=pet.id,
                case_type=CaseType.lost,
                title="Nube perdida cerca del parque",
                description="Se soltó del arnés durante el paseo. Responde a su nombre.",
                species=PetSpecies.perro,
                breed="Husky",
                sex=PetSex.hembra,
                size=PetSize.mediano,
                color="blanco y gris",
                latitude=19.4326,
                longitude=-99.1332,
                contact_name=user.full_name,
                contact_phone="+52 55 1234 5678",
            )
        )

        await db.commit()
        print("Seed completado:")
        print("  admin@citypet.local / admin12345")
        print("  usuario@citypet.local / usuario123")
        print("  negocio@citypet.local / negocio123")


if __name__ == "__main__":
    asyncio.run(seed())
