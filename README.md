# City Pet — Smart Pet Community Platform

Plataforma web y móvil del ecosistema **Argnix** para conectar negocios pet-friendly, comunidad activa y bienestar animal urbano.

> *"City Pet no comienza como una fundación. Comienza como infraestructura."*

## Arquitectura

| Capa | Tecnología |
|------|------------|
| App móvil | React Native + Expo + TypeScript |
| Web / Admin | Next.js 15 + TypeScript |
| API | FastAPI + PostgreSQL + Redis |
| Infra | Docker Compose |

## Estructura del monorepo

```
city-pet/
├── apps/
│   ├── api/       # Backend FastAPI (MVP)
│   ├── web/       # Landing + Dashboard operativo
│   └── mobile/    # App iOS/Android (Expo)
├── packages/
│   └── shared/    # Tipos y constantes compartidos
├── docker-compose.yml
└── docs/
```

## Módulos MVP (según documento base v1.0)

- **Usuarios** — Auth JWT, roles (user / business / admin)
- **Negocios** — Perfiles, insignias, verificación
- **Mapa** — Geolocalización de puntos pet-friendly
- **Comunidad** — Feed, campañas, reportes de animales
- **Perdidos y Encontrados** — Fichas de mascota, casos, avistamientos, matching, alertas y cartel público con QR
- **Administración** — Panel de gestión y moderación
- **Analítica** — Métricas de actividad y engagement

## Tests

```bash
cd apps/api
pip install -r requirements-dev.txt
pytest
```

## Inicio rápido

### 1. Infraestructura

```bash
docker compose up -d
cp .env.example .env
```

### 2. API (Python 3.11+)

```bash
cd apps/api
python -m venv .venv
.venv\Scripts\activate          # Windows
pip install -r requirements.txt
python seed.py                  # datos de demo
uvicorn app.main:app --reload --port 8000
```

Documentación interactiva: http://localhost:8000/docs

### 3. Web

```bash
npm install
npm run dev:web
```

- Landing: http://localhost:3000
- Dashboard: http://localhost:3000/dashboard

### 4. App móvil

```bash
npm run dev:mobile
```

Usa Expo Go. En dispositivo físico, configura `EXPO_PUBLIC_API_URL` con la IP de tu máquina.

## Cuentas de demo (tras seed)

| Email | Contraseña | Rol |
|-------|------------|-----|
| admin@citypet.local | admin12345 | admin |
| usuario@citypet.local | usuario123 | user |
| negocio@citypet.local | negocio123 | business |

## Roadmap

| Etapa | Estado |
|-------|--------|
| 1. Fundación Digital | En curso (este repo) |
| 2. MVP | Estructura base lista |
| 3. Expansión Comercial | Planificado |
| 4–6. BI, IoT, Fundación | Fuera de alcance MVP |

## Licencia

Documento confidencial — Uso interno Argnix.
