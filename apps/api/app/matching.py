"""Motor de coincidencias perdido/encontrado.

La interfaz `MatchScorer` es deliberadamente mínima: hoy la implementa
`RuleBasedMatcher` (reglas deterministas). Una futura implementación con
visión artificial solo debe cumplir el mismo protocolo y registrarse con
`set_matcher()`; el resto del sistema no cambia.
"""
from dataclasses import dataclass, field
from math import asin, cos, radians, sin, sqrt
from typing import Protocol

MATCH_THRESHOLD = 0.5


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    d_lat = radians(lat2 - lat1)
    d_lng = radians(lng2 - lng1)
    a = sin(d_lat / 2) ** 2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(d_lng / 2) ** 2
    return 2 * 6371.0 * asin(sqrt(a))


@dataclass
class MatchResult:
    score: float
    factors: list[str] = field(default_factory=list)
    distance_km: float | None = None


class MatchScorer(Protocol):
    def score(self, lost: object, found: object) -> MatchResult: ...


def _tokens(value: str | None) -> set[str]:
    return {t for t in (value or "").lower().replace(",", " ").split() if t}


class RuleBasedMatcher:
    """Puntaje 0..1 por especie, atributos, distancia y tiempo."""

    def score(self, lost: object, found: object) -> MatchResult:
        if lost.species and found.species and lost.species != found.species:
            return MatchResult(0.0, ["especie distinta"])

        score = 0.0
        factors: list[str] = []

        if lost.species and found.species:
            score += 0.40
            factors.append("misma especie")

        if lost.sex == found.sex and lost.sex.value != "desconocido":
            score += 0.15
            factors.append("mismo sexo")
        elif lost.sex.value != "desconocido" and found.sex.value != "desconocido":
            score -= 0.15
            factors.append("sexo distinto")

        if lost.size == found.size and lost.size.value != "desconocido":
            score += 0.10
            factors.append("mismo tamaño")

        overlap = _tokens(lost.color) & _tokens(found.color)
        if overlap:
            score += min(0.15, 0.05 * len(overlap))
            factors.append(f"color compatible: {', '.join(sorted(overlap))}")

        if lost.breed and found.breed and lost.breed.lower() == found.breed.lower():
            score += 0.10
            factors.append("misma raza")

        distance = haversine_km(lost.latitude, lost.longitude, found.latitude, found.longitude)
        radius = max(lost.search_radius_km, 0.5)
        if distance <= radius:
            score += 0.15 * (1 - distance / radius)
            factors.append(f"a {distance:.1f} km")

        if lost.last_seen_at and found.last_seen_at:
            delta_days = abs((found.last_seen_at - lost.last_seen_at).total_seconds()) / 86400
            if delta_days <= 7:
                score += 0.10 * (1 - delta_days / 7)
                factors.append(f"avistado en {delta_days:.0f} días")

        return MatchResult(score=max(0.0, min(1.0, score)), factors=factors, distance_km=distance)


_scorer: MatchScorer = RuleBasedMatcher()


def get_matcher() -> MatchScorer:
    return _scorer


def set_matcher(matcher: MatchScorer) -> None:
    global _scorer
    _scorer = matcher
