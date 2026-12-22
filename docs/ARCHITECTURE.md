# Arquitectura City Pet v1.0 MVP

## Visión

City Pet es el núcleo del ecosistema Argnix: una red inteligente de negocios pet-friendly, comunidad y tecnología orientada al bienestar animal urbano.

## Diagrama de capas

```mermaid
flowchart TB
    subgraph clients [Clientes]
        Mobile[Expo App]
        Web[Next.js Web]
    end

    subgraph api [Backend]
        FastAPI[FastAPI API]
        Auth[JWT Auth]
    end

    subgraph data [Datos]
        PG[(PostgreSQL)]
        Redis[(Redis)]
    end

    Mobile --> FastAPI
    Web --> FastAPI
    FastAPI --> Auth
    FastAPI --> PG
    FastAPI --> Redis
```

## Módulos y endpoints

| Módulo | Prefijo | Responsabilidad |
|--------|---------|-----------------|
| Auth | `/api/v1/auth` | Registro, login, perfil |
| Negocios | `/api/v1/businesses` | CRUD perfiles comerciales |
| Mapa | `/api/v1/map` | Puntos geolocalizados + casos activos |
| Comunidad | `/api/v1/community` | Posts, campañas, reportes |
| Perdidos y Encontrados | `/api/v1/lostfound` | Mascotas, casos, avistamientos, matching, alertas |
| Admin | `/api/v1/admin` | Gestión interna Argnix + métricas Lost & Found |
| Analítica | `/api/v1/analytics` | Métricas de plataforma |

### Flujo Lost & Found

`Mascota → Caso → Avistamientos → Mapa → Matching → Alertas → Recuperación`

- **PetProfile / PetPhoto** — ficha de mascota con múltiples fotos.
- **LostFoundCase** (`lost` / `found` / `rescue`; estados `active`, `searching`,
  `possible_match`, `recovered`, `closed`) — incluye token público para URL
  compartible y cartel con QR.
- **Sighting** — avistamiento con foto, ubicación y fecha.
- **CaseMatch** — coincidencia sugerida/confirmada/descartada.
- **EventLog** — auditoría de todas las acciones del caso (timeline).
- **Notification** — alertas de coincidencia, avistamiento y cambio de estado.

El motor de matching vive en `app/matching.py` tras la interfaz `MatchScorer`.
Hoy la implementa `RuleBasedMatcher` (reglas deterministas por especie,
atributos, distancia y tiempo). Para sustituirlo por visión artificial basta
registrar otra implementación con `set_matcher()`.

La ubicación expuesta públicamente se difumina según `privacy_radius_m`;
el contacto solo se publica si `show_contact_publicly` es verdadero.

### Tests

```bash
cd apps/api
pip install -r requirements-dev.txt
pytest
```

Unitarios (motor de matching) e integración (flujo completo sobre SQLite en
memoria) en `apps/api/tests/`.

## Modelo de datos

- `users` — roles: user, business, admin
- `businesses` — categoría, ubicación, insignias, verificación
- `posts` — feed comunitario
- `campaigns` — campañas de impacto
- `animal_reports` — reportes de vulnerabilidad
- `pet_profiles` / `pet_photos` — mascotas registradas
- `lost_found_cases` — casos perdido/encontrado/rescate
- `sightings` — avistamientos
- `case_matches` — coincidencias sugeridas
- `event_logs` — auditoría / timeline
- `notifications` — alertas para el usuario

## Fuera del alcance MVP (interfaces preparadas)

- Scraping de redes sociales y cámaras
- Visión artificial (sustituye a `RuleBasedMatcher` vía `set_matcher`)
- Hardware IoT (comederos, sensores, cámaras)
- Automatización operativa completa

## Evolución planificada

1. **Etapa 2** — Completar flujos móviles (auth, crear posts, reportes)
2. **Etapa 3** — Onboarding de partners, campañas Lument
3. **Etapa 4** — BI empresarial y dashboards avanzados
4. **Etapa 5** — Smart Points IoT en mapa
5. **Etapa 6** — Fundación formal (esterilización, adopción)
