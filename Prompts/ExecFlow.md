Implementa el siguiente paso del MVP Lost & Found: convertir el flujo backend existente en un flujo ejecutable desde Mobile.

CONTEXTO:
FastAPI + PostgreSQL backend.
Expo/React Native mobile.
Web existente.
Lost & Found ya implementado y hardenizado.
28 tests backend, TypeScript web/mobile OK.

GAP ACTUAL:
Mobile solo permite consultar/compartir casos.
No existe flujo completo de autenticación ni creación de mascotas/casos/avistamientos.

OBJETIVO:
Permitir:

Registro/Login
→ Mis mascotas
→ Crear mascota
→ Crear caso perdido/encontrado
→ Compartir caso
→ Registrar avistamiento
→ Consultar posibles matches
→ Recibir notificación
→ Confirmar recuperación.

REQUISITOS:

1. AUTH
- Reutilizar cualquier infraestructura existente.
- No crear un sistema paralelo.
- Persistencia segura de sesión.
- Logout.
- Manejar expiración de sesión.

2. PETS
Crear pantalla "Mis mascotas".
Crear/editar PetProfile.
Permitir múltiples fotografías.
Validar campos obligatorios.

3. CASES
Crear LostFoundCase desde Mobile.
Campos:
- tipo
- mascota
- ubicación
- fecha/hora
- descripción
- privacidad
- características relevantes.
Mostrar confirmación y enlace público.

4. SIGHTINGS
Desde un caso activo:
- registrar avistamiento;
- fotografía opcional;
- ubicación;
- fecha/hora;
- descripción.
Usar las APIs existentes.

5. TRACKING
Crear pantalla "Mis casos":
- activos;
- posibles coincidencias;
- recuperados.
Cada caso debe mostrar timeline, sightings, matches y acciones disponibles según permisos.

6. NOTIFICATIONS
Integrar GET notifications.
Mostrar unread count.
Permitir marcar como leído.
No implementar push notifications todavía si no existe infraestructura.

7. PRIVACY
No exponer coordenadas exactas cuando corresponda.
Respetar show_contact_publicly.
No guardar secretos en código.
Mantener autorización del backend como autoridad final.

8. UX
Mobile-first.
Flujos cortos.
Estados loading/error/empty.
Confirmación antes de acciones irreversibles.
No rediseñar toda la aplicación.

9. TESTING
Agregar tests mínimos para:
- auth;
- crear mascota;
- crear caso;
- crear avistamiento;
- consultar match;
- recuperar caso.
No romper tests existentes.

10. NO HACER
- No scraping.
- No Social Monitor.
- No cámaras.
- No visión artificial.
- No Alembic.
- No cambiar FastAPI.
- No reescribir módulos existentes.
- No agregar funcionalidades fuera del flujo.

CRITERIO DE ACEPTACIÓN:
Una persona nueva puede instalar/abrir Mobile, autenticarse, registrar una mascota, reportarla como perdida, compartir el caso, recibir un avistamiento compatible, consultar el match y marcar la mascota como recuperada.

Ejecutar:
pytest
npx tsc --noEmit web
npx tsc --noEmit mobile

Entregar únicamente cambios necesarios + resumen de archivos + resultados de tests.