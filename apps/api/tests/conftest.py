import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from sqlalchemy.ext.compiler import compiles
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app


@compiles(PG_UUID, "sqlite")
def _uuid_sqlite(type_, compiler, **kw):  # pragma: no cover - infra de tests
    return "CHAR(32)"


@pytest.fixture
async def client():
    engine = create_async_engine(
        "sqlite+aiosqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    session_factory = async_sessionmaker(engine, expire_on_commit=False)

    async def override_get_db():
        async with session_factory() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac
    app.dependency_overrides.clear()
    await engine.dispose()


async def register_and_login(client: AsyncClient, email: str) -> str:
    payload = {"email": email, "password": "secret123", "full_name": "Test User"}
    res = await client.post("/api/v1/auth/register", json=payload)
    assert res.status_code == 201, res.text
    res = await client.post("/api/v1/auth/login", json={"email": email, "password": "secret123"})
    assert res.status_code == 200, res.text
    return res.json()["access_token"]


def auth(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


async def create_case(client: AsyncClient, token: str, payload: dict) -> dict:
    res = await client.post("/api/v1/lostfound/cases", json=payload, headers=auth(token))
    assert res.status_code == 201, res.text
    return res.json()
