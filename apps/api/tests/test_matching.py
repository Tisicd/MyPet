from datetime import UTC, datetime, timedelta
from types import SimpleNamespace

from app.matching import MATCH_THRESHOLD, RuleBasedMatcher, get_matcher, haversine_km, set_matcher
from app.models import PetSex, PetSize, PetSpecies


def make_pet(
    species=PetSpecies.perro,
    sex=PetSex.macho,
    size=PetSize.mediano,
    color="marron dorado",
    breed="labrador",
    lat=19.4326,
    lng=-99.1332,
    radius=5.0,
    last_seen_at=None,
):
    return SimpleNamespace(
        species=species,
        sex=sex,
        size=size,
        color=color,
        breed=breed,
        latitude=lat,
        longitude=lng,
        search_radius_km=radius,
        last_seen_at=last_seen_at,
    )


def test_species_mismatch_scores_zero():
    result = RuleBasedMatcher().score(make_pet(species=PetSpecies.perro), make_pet(species=PetSpecies.gato))
    assert result.score == 0.0


def test_identical_pets_find_match():
    result = RuleBasedMatcher().score(make_pet(), make_pet())
    assert result.score >= MATCH_THRESHOLD


def test_distance_decays_score():
    matcher = RuleBasedMatcher()
    near = matcher.score(make_pet(), make_pet(lat=19.433, lng=-99.133))
    far = matcher.score(make_pet(), make_pet(lat=19.5, lng=-99.2))
    assert near.score > far.score


def test_recent_sighting_boosts_score():
    matcher = RuleBasedMatcher()
    now = datetime.now(UTC)
    sparse = {
        "sex": PetSex.desconocido,
        "size": PetSize.desconocido,
        "color": "",
        "breed": None,
        "lat": 19.5,
        "lng": -99.3,
    }
    without = matcher.score(make_pet(**sparse), make_pet(**sparse))
    with_time = matcher.score(
        make_pet(**sparse, last_seen_at=now), make_pet(**sparse, last_seen_at=now)
    )
    assert with_time.score > without.score


def test_partial_match_is_above_threshold():
    matcher = RuleBasedMatcher()
    partial = {
        "sex": PetSex.desconocido,
        "size": PetSize.mediano,
        "color": "negro",
        "breed": None,
        "lat": 19.4327,
        "lng": -99.1332,
    }
    result = matcher.score(make_pet(**partial), make_pet(**{**partial, "color": "blanco"}))
    assert result.score >= MATCH_THRESHOLD


def test_species_only_and_far_is_below_threshold():
    matcher = RuleBasedMatcher()
    sparse = {
        "sex": PetSex.desconocido,
        "size": PetSize.desconocido,
        "color": "",
        "breed": None,
        "radius": 5.0,
    }
    result = matcher.score(
        make_pet(**sparse), make_pet(**sparse, lat=20.5, lng=-100.5)
    )
    assert result.score < MATCH_THRESHOLD


def test_incompatible_distance_lowers_sharply():
    matcher = RuleBasedMatcher()
    sparse = {
        "sex": PetSex.desconocido,
        "size": PetSize.desconocido,
        "color": "",
        "breed": None,
        "radius": 3.0,
    }
    near = matcher.score(make_pet(**sparse), make_pet(**sparse, lat=19.433))
    far = matcher.score(make_pet(**sparse), make_pet(**sparse, lat=19.60))
    assert near.score >= MATCH_THRESHOLD
    assert far.score < MATCH_THRESHOLD
    assert near.score > far.score


def test_significant_time_gap_removes_bonus():
    matcher = RuleBasedMatcher()
    now = datetime.now(UTC)
    sparse = {"sex": PetSex.desconocido, "size": PetSize.mediano, "color": "", "breed": None}
    same_day = matcher.score(
        make_pet(**sparse, last_seen_at=now),
        make_pet(**sparse, last_seen_at=now + timedelta(hours=2)),
    )
    gap = matcher.score(
        make_pet(**sparse, last_seen_at=now),
        make_pet(**sparse, last_seen_at=now + timedelta(days=30)),
    )
    assert same_day.score > gap.score


def test_matcher_can_be_swapped():
    class Stub:
        def score(self, lost, found):
            from app.matching import MatchResult

            return MatchResult(1.0, ["stub"])

    previous = get_matcher()
    set_matcher(Stub())
    try:
        assert get_matcher().score(make_pet(), make_pet()).score == 1.0
    finally:
        set_matcher(previous)


def test_haversine_same_point_is_zero():
    assert haversine_km(19.43, -99.13, 19.43, -99.13) == 0.0
