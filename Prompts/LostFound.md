Extiende el proyecto existente City Pet para implementar el MVP Lost & Found.

OBJETIVO:
Crear el flujo completo perdido/encontrado:
Mascota → Caso → Avistamientos → Mapa → Matching → Alertas → Recuperación.

MÓDULOS:
1. PetProfile: múltiples fotos, especie, raza, sexo, edad, tamaño, color y características.
2. LostFoundCase: Lost/Found/Rescue; estados Active/Searching/PossibleMatch/Recovered/Closed.
3. Sighting: foto, ubicación, fecha/hora, descripción y relación con casos.
4. Matching: inicialmente reglas determinísticas por especie, atributos, distancia y tiempo. Diseñar interfaz para sustituirlo después por visión artificial.
5. Timeline/EventLog: registrar todas las acciones importantes.
6. Notifications: eventos de coincidencia, avistamiento y cambios de caso.
7. Map: última ubicación, avistamientos y zonas de búsqueda.
8. PublicCase: URL pública + cartel compartible + QR.
9. AdminDashboard: casos activos, recuperados, avistamientos y métricas básicas.

REQUISITOS:
- Reutilizar arquitectura existente; no reescribir módulos funcionales.
- ASP.NET Core + PostgreSQL/PostGIS si ya son el stack actual.
- API REST limpia.
- Migraciones versionadas.
- Validación de dominio.
- Autorización: propietario, reportante, operador/admin.
- Proteger datos personales y ubicación exacta del domicilio.
- Mantener auditoría de cambios.
- Tests unitarios + integración para los flujos críticos.
- No implementar todavía scraping de redes sociales, cámaras ni visión artificial.
- Preparar interfaces/abstracciones para incorporarlos posteriormente.
- UI simple y funcional, priorizando móvil/PWA.

CRITERIO DE ACEPTACIÓN:
Un usuario puede registrar una mascota, crear un caso perdido, recibir avistamientos, visualizar el caso en mapa, generar una posible coincidencia, recibir una alerta y cerrar el caso como recuperado.

Entrega únicamente cambios concretos necesarios. Usa unified diff. No agregues boilerplate ni funcionalidades fuera del alcance.