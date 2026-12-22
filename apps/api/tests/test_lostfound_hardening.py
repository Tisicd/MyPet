from datetime import UTC, datetime, timedelta

from httpx import AsyncClient

from conftest import auth, create_case, register_and_login


def _base_case(**overrides) -> dict:
    payload = {
        "case_type": "lost",
        "title": "Caso de prueba",
        "species": "perro",
        "latitude": 19.4326,
        "longitude": -99.1332,
    }
    payload.update(overrides)
    return payload


async def _two_cases(client, owner_token, witness_token):
    lost = await create_case(client, owner_token, _base_case(title="Rex perdido"))
    found = await create_case(
        client,
        witness_token,
        _base_case(
            case_type="found",
            title="Labrador encontrado",
            species="perro",
            latitude=19.4330,
            longitude=-99.1340,
            last_seen_at=datetime.now(UTC).isoformat(),
        ),
    )
    return lost, found


# --- Matching ---------------------------------------------------------------


async def test_sighting_triggers_matching_and_notifications(client: AsyncClient):
    owner = await register_and_login(client, "hard_owner1@example.com")
    witness = await register_and_login(client, "hard_witness1@example.com")
    lost, found = await _two_cases(client, owner, witness)

    assert (await client.get(f"/api/v1/lostfound/cases/{lost['id']}/matches", headers=auth(owner))).json() == []

    res = await client.post(
        f"/api/v1/lostfound/cases/{lost['id']}/sightings",
        json={"description": "Lo vi en el parque", "latitude": 19.4331, "longitude": -99.1339},
        headers=auth(witness),
    )
    assert res.status_code == 201, res.text

    matches = (
        await client.get(f"/api/v1/lostfound/cases/{lost['id']}/matches", headers=auth(owner))
    ).json()
    assert len(matches) == 1, matches
    assert matches[0]["candidate"]["id"] == found["id"]

    notifications = (
        await client.get("/api/v1/lostfound/notifications", headers=auth(owner))
    ).json()
    types = {n["type"] for n in notifications}
    assert {"match", "sighting"} <= types


async def test_matching_multiple_candidates(client: AsyncClient):
    owner = await register_and_login(client, "hard_owner2@example.com")
    w1 = await register_and_login(client, "hard_w1@example.com")
    w2 = await register_and_login(client, "hard_w2@example.com")
    lost = await create_case(client, owner, _base_case(title="Multi perdido"))
    f1 = await create_case(
        client, w1, _base_case(case_type="found", title="Encontrado 1", latitude=19.4330)
    )
    f2 = await create_case(
        client, w2, _base_case(case_type="found", title="Encontrado 2", latitude=19.4328)
    )
    matches = (
        await client.post(f"/api/v1/lostfound/cases/{lost['id']}/matches/run", headers=auth(owner))
    ).json()
    assert {m["candidate"]["id"] for m in matches} == {f1["id"], f2["id"]}
    scores = [m["score"] for m in matches]
    assert scores == sorted(scores, reverse=True)


async def test_matching_no_candidates(client: AsyncClient):
    owner = await register_and_login(client, "hard_owner3@example.com")
    lost = await create_case(client, owner, _base_case(title="Solo"))
    matches = (
        await client.post(f"/api/v1/lostfound/cases/{lost['id']}/matches/run", headers=auth(owner))
    ).json()
    assert matches == []
    detail = (await client.get(f"/api/v1/lostfound/cases/{lost['id']}", headers=auth(owner))).json()
    assert detail["status"] == "active"


async def test_matching_dedup_on_repeat(client: AsyncClient):
    owner = await register_and_login(client, "hard_owner4@example.com")
    witness = await register_and_login(client, "hard_witness4@example.com")
    lost, _ = await _two_cases(client, owner, witness)
    for _ in range(2):
        await client.post(f"/api/v1/lostfound/cases/{lost['id']}/matches/run", headers=auth(owner))
    matches = (
        await client.get(f"/api/v1/lostfound/cases/{lost['id']}/matches", headers=auth(owner))
    ).json()
    assert len(matches) == 1
    notifications = (
        await client.get("/api/v1/lostfound/notifications", headers=auth(owner))
    ).json()
    assert sum(1 for n in notifications if n["type"] == "match") == 1


# --- Domain negatives -------------------------------------------------------


async def test_invalid_status_transitions(client: AsyncClient):
    owner = await register_and_login(client, "hard_owner5@example.com")
    case = await create_case(client, owner, _base_case(title="Transiciones"))
    assert (
        await client.patch(
            f"/api/v1/lostfound/cases/{case['id']}/status",
            json={"status": "recovered"},
            headers=auth(owner),
        )
    ).status_code == 200
    res = await client.patch(
        f"/api/v1/lostfound/cases/{case['id']}/status",
        json={"status": "active"},
        headers=auth(owner),
    )
    assert res.status_code == 409


async def test_duplicate_active_case_rejected(client: AsyncClient):
    owner = await register_and_login(client, "hard_owner6@example.com")
    pet = (
        await client.post(
            "/api/v1/lostfound/pets",
            json={"name": "Nube", "species": "perro"},
            headers=auth(owner),
        )
    ).json()
    assert (
        await create_case(client, owner, _base_case(title="Primero", pet_id=pet["id"])) is not None
    )
    res = await client.post(
        "/api/v1/lostfound/cases",
        json=_base_case(title="Duplicado", pet_id=pet["id"]),
        headers=auth(owner),
    )
    assert res.status_code == 409


async def test_closed_case_rejects_sighting_and_matching(client: AsyncClient):
    owner = await register_and_login(client, "hard_owner7@example.com")
    witness = await register_and_login(client, "hard_witness7@example.com")
    case = await create_case(client, owner, _base_case(title="Cerrado"))
    await client.patch(
        f"/api/v1/lostfound/cases/{case['id']}/status",
        json={"status": "closed"},
        headers=auth(owner),
    )
    sighting = await client.post(
        f"/api/v1/lostfound/cases/{case['id']}/sightings",
        json={"description": "tarde", "latitude": 19.43, "longitude": -99.13},
        headers=auth(witness),
    )
    assert sighting.status_code == 409
    run = await client.post(
        f"/api/v1/lostfound/cases/{case['id']}/matches/run", headers=auth(owner)
    )
    assert run.status_code == 409


async def test_future_dates_rejected(client: AsyncClient):
    owner = await register_and_login(client, "hard_owner8@example.com")
    future = (datetime.now(UTC) + timedelta(days=30)).isoformat()
    res = await client.post(
        "/api/v1/lostfound/cases",
        json=_base_case(title="Futuro", last_seen_at=future),
        headers=auth(owner),
    )
    assert res.status_code == 422

    case = await create_case(client, owner, _base_case(title="Futuro sighting"))
    res = await client.post(
        f"/api/v1/lostfound/cases/{case['id']}/sightings",
        json={"description": "futuro", "latitude": 19.43, "longitude": -99.13, "occurred_at": future},
        headers=auth(owner),
    )
    assert res.status_code == 422


async def test_invalid_coordinates_rejected(client: AsyncClient):
    owner = await register_and_login(client, "hard_owner9@example.com")
    res = await client.post(
        "/api/v1/lostfound/cases",
        json=_base_case(title="Malas coords", latitude=200.0),
        headers=auth(owner),
    )
    assert res.status_code == 422


# --- Privacy / authorization ------------------------------------------------


async def test_owner_only_endpoints_reject_stranger(client: AsyncClient):
    owner = await register_and_login(client, "hard_owner10@example.com")
    stranger = await register_and_login(client, "hard_stranger10@example.com")
    case = await create_case(client, owner, _base_case(title="Privado"))
    endpoints = [
        ("get", f"/api/v1/lostfound/cases/{case['id']}"),
        ("get", f"/api/v1/lostfound/cases/{case['id']}/timeline"),
        ("get", f"/api/v1/lostfound/cases/{case['id']}/sightings"),
        ("get", f"/api/v1/lostfound/cases/{case['id']}/map"),
        ("get", f"/api/v1/lostfound/cases/{case['id']}/matches"),
        ("patch", f"/api/v1/lostfound/cases/{case['id']}/status"),
    ]
    for method, url in endpoints:
        if method == "get":
            res = await client.get(url, headers=auth(stranger))
        else:
            res = await client.patch(url, json={"status": "closed"}, headers=auth(stranger))
        assert res.status_code == 403, (url, res.status_code)


async def test_pet_ownership_enforced(client: AsyncClient):
    owner = await register_and_login(client, "hard_owner11@example.com")
    other = await register_and_login(client, "hard_other11@example.com")
    pet = (
        await client.post(
            "/api/v1/lostfound/pets",
            json={"name": "Luna", "species": "gato"},
            headers=auth(owner),
        )
    ).json()
    assert (await client.get(f"/api/v1/lostfound/pets/{pet['id']}", headers=auth(other))).status_code == 403
    res = await client.post(
        "/api/v1/lostfound/cases",
        json=_base_case(title="Ajeno", pet_id=pet["id"]),
        headers=auth(other),
    )
    assert res.status_code == 403


async def test_public_case_never_exposes_email(client: AsyncClient):
    owner = await register_and_login(client, "hard_owner12@example.com")
    case = await create_case(
        client,
        owner,
        _base_case(
            title="Contacto",
            privacy_radius_m=1000,
            contact_name="Ana",
            contact_phone="+52 55 0000 0000",
            contact_email="ana@example.com",
            show_contact_publicly=True,
        ),
    )
    public = (
        await client.get(f"/api/v1/lostfound/public/cases/{case['public_token']}")
    ).json()
    assert "contact_email" not in public
    assert public["contact_name"] == "Ana"
    assert public["contact_phone"] == "+52 55 0000 0000"
    assert public["latitude"] != case["exact_latitude"]

    detail = (await client.get(f"/api/v1/lostfound/cases/{case['id']}", headers=auth(owner))).json()
    assert detail["contact_email"] == "ana@example.com"


async def test_unknown_public_token_returns_404(client: AsyncClient):
    res = await client.get("/api/v1/lostfound/public/cases/00000000-0000-0000-0000-000000000000")
    assert res.status_code == 404


# --- Timeline / filters -----------------------------------------------------


async def test_timeline_records_full_lifecycle(client: AsyncClient):
    owner = await register_and_login(client, "hard_owner13@example.com")
    witness = await register_and_login(client, "hard_witness13@example.com")
    lost, _ = await _two_cases(client, owner, witness)
    await client.post(
        f"/api/v1/lostfound/cases/{lost['id']}/sightings",
        json={"description": "avistado", "latitude": 19.4331, "longitude": -99.1339},
        headers=auth(witness),
    )
    matches = (
        await client.get(f"/api/v1/lostfound/cases/{lost['id']}/matches", headers=auth(owner))
    ).json()
    await client.patch(
        f"/api/v1/lostfound/matches/{matches[0]['id']}",
        json={"status": "confirmed"},
        headers=auth(owner),
    )
    await client.patch(
        f"/api/v1/lostfound/cases/{lost['id']}/status",
        json={"status": "recovered"},
        headers=auth(owner),
    )
    timeline = (
        await client.get(f"/api/v1/lostfound/cases/{lost['id']}/timeline", headers=auth(owner))
    ).json()
    types = {e["event_type"] for e in timeline}
    assert {
        "case_created",
        "sighting_added",
        "match_found",
        "status_changed",
        "match_confirmed",
        "recovered",
    } <= types


async def test_case_filters(client: AsyncClient):
    owner = await register_and_login(client, "hard_owner14@example.com")
    await create_case(client, owner, _base_case(title="Perro perdido", species="perro"))
    await create_case(
        client, owner, _base_case(title="Gato encontrado", species="gato", case_type="found")
    )

    perro = (
        await client.get("/api/v1/lostfound/cases?species=perro")
    ).json()
    assert len(perro) == 1 and perro[0]["species"] == "perro"

    lost = (await client.get("/api/v1/lostfound/cases?case_type=lost")).json()
    assert all(c["case_type"] == "lost" for c in lost) and len(lost) == 1

    active = (await client.get("/api/v1/lostfound/cases?active_only=true")).json()
    assert len(active) == 2

    future = (await client.get("/api/v1/lostfound/cases?date_from=2999-01-01T00:00:00")).json()
    assert future == []
