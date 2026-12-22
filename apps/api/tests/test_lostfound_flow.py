from datetime import UTC, datetime

from httpx import AsyncClient

from conftest import auth, create_case as _create_case, register_and_login


async def test_full_lost_found_recovery_flow(client: AsyncClient):
    owner = await register_and_login(client, "owner@example.com")
    witness = await register_and_login(client, "witness@example.com")

    pet = (
        await client.post(
            "/api/v1/lostfound/pets",
            json={
                "name": "Rex",
                "species": "perro",
                "sex": "macho",
                "size": "mediano",
                "color": "marron",
                "breed": "labrador",
                "photo_urls": ["https://cdn.test/rex.jpg"],
            },
            headers=auth(owner),
        )
    ).json()

    lost = await _create_case(
        client,
        owner,
        {
            "case_type": "lost",
            "title": "Rex perdido en el centro",
            "description": "Se asustó con fuegos artificiales.",
            "pet_id": pet["id"],
            "species": "perro",
            "latitude": 19.4326,
            "longitude": -99.1332,
            "privacy_radius_m": 300,
            "search_radius_km": 5,
        },
    )
    assert lost["status"] == "active"
    assert lost["exact_latitude"] == 19.4326

    found = await _create_case(
        client,
        witness,
        {
            "case_type": "found",
            "title": "Perro labrador encontrado",
            "species": "perro",
            "latitude": 19.4330,
            "longitude": -99.1340,
            "last_seen_at": datetime.now(UTC).isoformat(),
            "show_contact_publicly": False,
        },
    )

    matches = (
        await client.post(
            f"/api/v1/lostfound/cases/{lost['id']}/matches/run", headers=auth(owner)
        )
    ).json()
    assert len(matches) == 1, matches
    assert matches[0]["candidate"]["id"] == found["id"]
    assert matches[0]["score"] >= 0.5

    detail = (
        await client.get(f"/api/v1/lostfound/cases/{lost['id']}", headers=auth(owner))
    ).json()
    assert detail["status"] == "possible_match"

    notifications = (
        await client.get("/api/v1/lostfound/notifications", headers=auth(owner))
    ).json()
    assert any(n["type"] == "match" for n in notifications)

    sighting = await client.post(
        f"/api/v1/lostfound/cases/{lost['id']}/sightings",
        json={
            "description": "Lo vi cerca del parque",
            "latitude": 19.4350,
            "longitude": -99.1280,
        },
        headers=auth(witness),
    )
    assert sighting.status_code == 201, sighting.text

    sightings = (
        await client.get(f"/api/v1/lostfound/cases/{lost['id']}/sightings", headers=auth(owner))
    ).json()
    assert len(sightings) == 1

    timeline = (
        await client.get(f"/api/v1/lostfound/cases/{lost['id']}/timeline", headers=auth(owner))
    ).json()
    event_types = {e["event_type"] for e in timeline}
    assert {"case_created", "match_found", "sighting_added"} <= event_types

    recovered = await client.patch(
        f"/api/v1/lostfound/cases/{lost['id']}/status",
        json={"status": "recovered"},
        headers=auth(owner),
    )
    assert recovered.status_code == 200, recovered.text
    assert recovered.json()["status"] == "recovered"
    assert recovered.json()["recovered_at"] is not None


async def test_public_case_blurs_location_and_hides_contact(client: AsyncClient):
    owner = await register_and_login(client, "owner2@example.com")
    lost = await _create_case(
        client,
        owner,
        {
            "case_type": "lost",
            "title": "Gata perdida",
            "species": "gato",
            "latitude": 19.4326,
            "longitude": -99.1332,
            "privacy_radius_m": 300,
            "contact_name": "Ana",
            "contact_phone": "+52 55 0000 0000",
            "show_contact_publicly": False,
        },
    )

    public = (await client.get(f"/api/v1/lostfound/public/cases/{lost['public_token']}")).json()
    assert public["contact_name"] is None
    assert public["contact_phone"] is None
    assert abs(public["latitude"] - 19.4326) < 0.01

    poster = await client.get(f"/api/v1/lostfound/public/cases/{lost['public_token']}/poster")
    assert poster.status_code == 200
    assert "text/html" in poster.headers["content-type"]


async def test_only_owner_can_read_case_detail(client: AsyncClient):
    owner = await register_and_login(client, "owner3@example.com")
    stranger = await register_and_login(client, "stranger@example.com")
    lost = await _create_case(
        client,
        owner,
        {
            "case_type": "lost",
            "title": "Caso privado",
            "species": "perro",
            "latitude": 19.43,
            "longitude": -99.13,
        },
    )
    res = await client.get(f"/api/v1/lostfound/cases/{lost['id']}", headers=auth(stranger))
    assert res.status_code == 403
