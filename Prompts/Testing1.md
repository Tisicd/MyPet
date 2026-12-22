Ahora NO agregues nuevas funcionalidades grandes.

Realiza una fase de HARDENING + VALIDACIÓN del MVP Lost & Found existente.

CONTEXTO:
El proyecto real usa FastAPI + PostgreSQL, frontend web/mobile.
El MVP ya implementa:
PetProfile, PetPhoto, LostFoundCase, Sighting, CaseMatch,
EventLog, Notification, RuleBasedMatcher, timeline, mapa,
matching, caso público, cartel HTML + QR y dashboard.

OBJETIVO:
Preparar el MVP para pruebas reales y detectar problemas de dominio,
UX, seguridad y consistencia antes de implementar Social Monitor,
visión artificial o cámaras.

TAREAS:

1. DOMAIN HARDENING
- Revisar todas las transiciones de LostFoundCase.
- Impedir estados inválidos.
- Validar fechas, coordenadas, ownership y referencias.
- Evitar duplicados obvios.
- Garantizar EventLog para cambios críticos.

2. MATCHING
Crear tests para:
- coincidencia alta;
- coincidencia parcial;
- especie diferente;
- distancia incompatible;
- diferencia temporal significativa;
- múltiples candidatos;
- casos sin candidatos.
No implementar todavía visión artificial.

3. PRIVACY
Auditar:
- ubicación pública difuminada;
- privacidad del domicilio;
- exposición de teléfono/email;
- token público;
- permisos propietario/actor/admin.
Agregar tests de autorización.

4. NOTIFICATIONS
Garantizar que:
- un nuevo Sighting pueda generar matches;
- un match relevante genere Notification;
- no se creen notificaciones duplicadas;
- el usuario pueda consultar su historial.

5. TIMELINE
Garantizar que:
- creación;
- actualización;
- avistamiento;
- matching;
- notificación;
- recuperación
queden correctamente registrados.

6. SEARCH/FILTERS
Agregar únicamente si faltan:
- especie;
- tipo de caso;
- estado;
- zona;
- fecha;
- activos/recuperados.

7. UX
Revisar flujo móvil:
crear mascota → crear caso → compartir → recibir avistamiento →
revisar coincidencia → recuperar.

Reducir pasos innecesarios.
No rediseñar completamente la UI.

8. TESTING
Agregar pruebas de integración del flujo completo y casos negativos.
No romper tests existentes.

REGLAS:
- No Alembic todavía.
- No scraping.
- No APIs de redes sociales.
- No cámaras.
- No visión artificial.
- No nuevas dependencias salvo necesidad demostrable.
- No reescribir arquitectura existente.
- Mantener FastAPI/PostgreSQL.
- Ejecutar tests y typecheck.
- Entregar resumen de cambios, archivos modificados y resultado de validación.