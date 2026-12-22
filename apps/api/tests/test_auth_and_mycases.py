from httpx import AsyncClient

from conftest import auth, create_case, register_and_login


async def test_register_login_and_me(client: AsyncClient):
    res = await client.post(
        "/api/v1/auth/register",
        json={"email": "flow@example.com", "password": "secret123", "full_name": "Flow User"},
    )
    assert res.status_code == 201, res.text
    assert res.json()["email"] == "flow@example.com"

    duplicate = await client.post(
        "/api/v1/auth/register",
        json={"email": "flow@example.com", "password": "secret123", "full_name": "Otro"},
    )
    assert duplicate.status_code == 400

    bad = await client.post(
        "/api/v1/auth/login", json={"email": "flow@example.com", "password": "wrong-pass"}
    )
    assert bad.status_code == 401

    token = await register_and_login(client, "flow2@example.com")
    me = await client.get("/api/v1/auth/me", headers=auth(token))
    assert me.status_code == 200
    assert me.json()["email"] == "flow2@example.com"

    anonymous = await client.get("/api/v1/auth/me")
    assert anonymous.status_code == 401


async def test_pet_update_replaces_photos(client: AsyncClient):
    owner = await register_and_login(client, "petupd@example.com")
    other = await register_and_login(client, "petupd2@example.com")
    pet = (
        await client.post(
            "/api/v1/lostfound/pets",
            json={"name": "Rex", "species": "perro", "photo_urls": ["a.jpg"]},
            headers=auth(owner),
        )
    ).json()
    res = await client.patch(
        f"/api/v1/lostfound/pets/{pet['id']}",
        json={"name": "Rexito", "photo_urls": ["u1.jpg", "u2.jpg"]},
        headers=auth(owner),
    )
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["name"] == "Rexito"
    assert [p["url"] for p in body["photos"]] == ["u1.jpg", "u2.jpg"]

    forbidden = await client.patch(
        f"/api/v1/lostfound/pets/{pet['id']}", json={"name": "Hack"}, headers=auth(other)
    )
    assert forbidden.status_code == 403


async def test_my_cases_only_returns_own(client: AsyncClient):
    owner = await register_and_login(client, "mine@example.com")
    other = await register_and_login(client, "notmine@example.com")

    coords = {"latitude": 19.43, "longitude": -99.13}
    await create_case(client, owner, {"case_type": "lost", "title": "Mío 1", **coords})
    mine2 = await create_case(client, owner, {"case_type": "found", "title": "Mío 2", **coords})
    await create_case(client, other, {"case_type": "lost", "title": "Ajeno", **coords})

    res = await client.get("/api/v1/lostfound/my/cases", headers=auth(owner))
    assert res.status_code == 200
    titles = [c["title"] for c in res.json()]
    assert set(titles) == {"Mío 1", "Mío 2"}
    assert any(c["id"] == mine2["id"] for c in res.json())

    anonymous = await client.get("/api/v1/lostfound/my/cases")
    assert anonymous.status_code == 401
