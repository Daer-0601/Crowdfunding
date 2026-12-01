# Brotar: revision general de seguridad, rutas y UX

> Informe inicial, previo a las correcciones de seguridad. Consulta [el estado actualizado](seguridad-corregida.md). El reproductor offline original conserva los casos del codigo anterior; las regresiones vigentes estan en los tests de backend.

Fecha: 2026-10-26. Agente: Codex. Alcance: repositorio y servicios locales de desarrollo.

## Resultado y limites

Frontend activo en http://127.0.0.1:5173 y API en http://localhost:3000; Swagger en http://localhost:3000/api/docs. Se revisaron las 65 operaciones de 53 rutas documentadas, codigo de todos los dominios y pantallas publicas en navegador movil (460 x 588).

Se confirmaron cuatro fallos de logica de seguridad mediante ejecucion aislada con dependencias ficticias, sin escribir en la base ni enviar correos. La configuracion de base es remota: no se crearon usuarios ni se modificaron organizaciones, aportes o registros existentes. No se hizo auditoria autenticada completa en vivo ni prueba de carga, escaneo de terceros, evaluacion visual de escritorio o auditoria de dependencias/CVE. Los paneles privados se revisaron en codigo y mediante sus barreras de acceso anonimo; no se afirma que sus flujos completos esten validados.

La revision detecta problemas concretos, no certifica ausencia de otras vulnerabilidades. No se modifico codigo funcional; los cambios de este trabajo son documentos y un reproductor aislado.

## Prioridad inmediata: seguridad

### SEC-01 — Alta: ingreso a organizaciones con un codigo generico

- Ruta: POST /organizations/join. Requiere una cuenta, pero no pertenecer al equipo.
- Evidencia: `backend/src/users/application/use-cases/join-organization-by-code.use-case.ts:48`. El DTO admite el texto BROTAR; al quitar el prefijo queda una cadena vacia y `orgPrefix.startsWith(cleanPrefix)` resulta verdadero. Se agrega al usuario a la primera organizacion devuelta por la consulta.
- Confirmacion: `offline-checks.cjs` valido el DTO real y ejecuto el caso de uso compilado contra una organizacion ficticia; se invoco la creacion de membresia.
- Impacto: incorporacion no autorizada y acceso a informacion de miembros; no demuestra por si sola privilegios administrativos globales.
- Correccion: token de invitacion aleatorio e independiente del ID/NIT, comparacion exacta tras normalizar, rechazo de vacios, expiracion y revocacion. Consultar solo la invitacion buscada, sin cargar todas las organizaciones y miembros.
- Mitigacion temporal: bloquear el endpoint de union hasta corregirlo. No se aplico esta mitigacion durante la auditoria.

### SEC-02 — Alta: detalles e invitaciones visibles a cuentas que no son miembros

- Ruta: GET /organizations/:id; el controlador solo exige JWT.
- Evidencia: `backend/src/users/application/use-cases/get-organization-by-id.use-case.ts:49`. `myMembership` se calcula pero su ausencia no bloquea la respuesta, que contiene miembros, emails, NIT, direccion e invitacion.
- Confirmacion: el caso de uso con un usuario ficticio ajeno devuelve la organizacion y su invitacion.
- Impacto: exposicion entre equipos y obtencion del acceso de invitacion; no se extrajeron datos de terceros para probarlo.
- Correccion: separar proyeccion publica y privada. La privada debe comprobar membresia o permiso administrativo explicito; el codigo de invitacion solo debe verse por roles autorizados. Si se desea un directorio publico, devolver solo los campos acordados.

### SEC-03 — Alta: un administrador de equipo puede asignar owner

- Ruta: PATCH /organizations/:id/members/:targetUserId.
- Evidencia: `backend/src/users/application/dto/organization.dto.ts:29` y `backend/src/users/application/use-cases/update-organization-member.use-case.ts:57`. La union TypeScript no valida en ejecucion: el DTO solo comprueba cadena no vacia. El rol persistido es String en Prisma.
- Confirmacion: `role: owner` pasa la validacion real y el caso de uso de un administrador ficticio lo escribe en otro miembro.
- Impacto: escalamiento dentro de la organizacion y ruptura del control del fundador. No equivale al rol admin global de Brotar.
- Correccion: validar con IsIn/enum y reglas de transicion. La transferencia de propiedad requiere flujo propio, autorizacion del propietario y transaccion que preserve las invariantes del equipo. Definir tambien si un admin puede nombrar otros administradores.

### SEC-04 — Alta: recuperar acceso reemplaza la clave antes de acreditar posesion

- Ruta: POST /auth/forgot-password, publica y limitada por IP.
- Evidencia: `backend/src/users/application/use-cases/forgot-password.use-case.ts:32`. Se genera una clave, se cambia y guarda el hash y despues se despacha el correo. Basta conocer el email para invalidar la clave vigente; un error de entrega deja al titular sin acceso por su clave anterior.
- Confirmacion: caso de uso real con repositorio, hasher y notificaciones ficticios; se verifico cambio y guardado sin token de recuperacion. No se solicito recuperacion sobre cuentas reales.
- Correccion: token aleatorio de un uso, hash del token almacenado, vencimiento corto y endpoint de confirmacion. Conservar la clave actual hasta validar el token. Limitar por cuenta y origen sin bloquear la cuenta por solicitar recuperacion.
- Referencia: [OWASP Forgot Password](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html).

### SEC-05 — Alta condicionada al acceso a logs: claves de recuperacion en texto claro

- Evidencia: `backend/src/users/application/use-cases/forgot-password.use-case.ts:36`; el logger imprime la clave temporal y el email. El proveedor de correo tambien imprime el contenido cuando no hay SMTP.
- Estado: confirmado por codigo; no se capturaron ni almacenaron contrasenas reales.
- Impacto: personas o servicios con acceso a los logs podrian conocer claves utilizables.
- Correccion: eliminar secretos del log, no enviar nuevas claves por email y registrar solo resultado e identificador de seguimiento sin datos sensibles. Revisar retencion y accesos a logs existentes.

## Endurecimiento y errores de API

### SEC-06 — Media: perfil sin DTO y politica de clave inconsistente

- Evidencia: `backend/src/users/infrastructure/controllers/user.controller.ts:61`. PATCH /users/me recibe `any`, por lo que ValidationPipe no tiene un DTO para comprobar el cuerpo. El caso de uso permite nuevas claves de seis caracteres mientras registro exige ocho.
- Estado: confirmado por codigo; no se modificaron perfiles en vivo. La asignacion de campos del caso de uso es explicita: no se demostro asignacion masiva de rol.
- Correccion: DTO de actualizacion con limites, tipos, esquema de avatar y validacion compartida de contrasena; validar telefono y devolver errores 400 previsibles para tipos invalidos.

### API-01 — Baja: IDs malformados producen 500 en dos rutas publicas

- Confirmado por HTTP: GET /campaigns/not-a-uuid/rewards y GET /contributions/campaign/not-a-uuid/summary devolvieron 500; el detalle de campana equivalente devuelve 400.
- Evidencia: `engagement/evidence/route-matrix.json`. En recompensas falta ParseUUIDPipe en campaignId.
- Correccion: aplicar validacion UUID uniforme antes de Prisma y mapear errores de negocio consistentemente. No se demostro inyeccion ni filtracion de stack por estas respuestas.

### SEC-07 — Media, riesgo de sesion: JWT de siete dias sin revocacion al cambiar clave

- Evidencia: jwt-token.service.ts firma tokens por siete dias; jwt.strategy.ts valida existencia, actividad y rol actual, pero no una version de sesion ni cambio de clave. Logout elimina el token solo del navegador.
- Estado: confirmado por arquitectura del codigo, sin prueba en vivo con tokens reales.
- Impacto: un token robado puede continuar utilizable despues del cambio de clave hasta expirar, salvo desactivacion de la cuenta.
- Correccion: definir revocacion (version de sesion o sesiones persistidas), acceso de menor duracion y renovacion controlada. localStorage aumenta la exposicion ante XSS; no se confirmo una via XSS en esta revision.

### API-02 — Baja / preparacion de despliegue: cabeceras y documentacion

- En respuestas locales se observa X-Powered-By y no se observaron CSP, X-Content-Type-Options, X-Frame-Options ni Referrer-Policy. Swagger se sirve publicamente.
- Esto no demuestra la configuracion de produccion: un proxy podria aplicar protecciones. La API JSON y el frontend requieren politicas adaptadas a su contenido, especialmente uploads y documentos.
- Revisar cabeceras del despliegue real, reducir fingerprinting y decidir explicitamente si Swagger debe ser publico. Su exposicion sola no constituye una vulnerabilidad alta.
- CORS funciona en las pruebas: el origen local recibe permiso; el origen ajeno no recibe Access-Control-Allow-Origin. Un 200 a curl no implica que CORS este abierto.
- OptionalJwtAuthGuard convierte token invalido en acceso anonimo: /campaigns/feed devolvio 200, mientras /users/me dio 401. Alinear el comentario y la politica deseada; no se demostro acceso privado mediante este comportamiento.

## Implementacion pendiente antes de dinero real

### PROD-01 — Bloqueante de produccion: pasarela simulada en todos los entornos

- Evidencia: `backend/src/contributions/contributions.module.ts:26`. ContributionsModule enlaza siempre SimulatedPaymentGateway; QR y transferencia se aprueban sin verificacion bancaria.
- Confirmacion aislada: el adaptador aprobo una solicitud QR ficticia, sin efectuar transaccion.
- El checkout SI informa que el pago es simulado: es correcto para demostracion. El problema seria desplegarlo como plataforma de cobro real sin una barrera de configuracion.
- Implementar adaptador real, webhooks autenticados, idempotencia de cobro y reconciliacion, reembolsos/compensacion ante conflictos y verificacion del monto/moneda en servidor. Impedir arrancar con pasarela simulada cuando el modo sea de cobro real.
- Revisar el caso de doble intento concurrente: la confirmacion de aporte tiene proteccion atomica en repositorio, pero el cobro externo ocurre antes. No se demostro doble cargo real; es un requisito para la futura integracion.

## UX, diseno y accesibilidad

### UX-01 — Alta: campanas vencidas siguen pareciendo activas

- Confirmado con API y navegador: tres campanas publicadas tienen cierre anterior al 26 de octubre; la destacada vence el 21 de octubre. Home muestra Ultimo dia y ofrece Apoyar ahora.
- Evidencia: `frontend/src/shared/utils/index.ts:17`; el calculo recorta valores negativos a cero y Home convierte cero en Ultimo dia. El backend de creacion de aporte si comprueba cierre.
- Mejora: distinguir cerrada de ultimo dia, explicar el resultado de la campana, desactivar el CTA de aportar cuando corresponde y excluir vencidas de la seleccion activa/destacada o mostrarlas en historial. No basta ocultar el boton: mantener la regla en servidor.

### UX-02 — Media: notificaciones e impacto prometen destinos distintos

- `frontend/src/shared/components/layout/Header/Header.tsx:208`: la campana de notificaciones redirige al login o al feed, sin bandeja; el indicador visual parece anunciar novedades inexistentes.
- BottomNavBar cambia Impacto entre Como funciona y el dashboard de patrocinador. Un creador autenticado es enviado a sponsor aunque ese rol no tiene permiso y puede acabar en 403; confirmado por codigo, sin sesion creador en navegador.
- Mejora: destinos y nombres estables por rol. Implementar notificaciones reales o retirar temporalmente el indicador. Llamar Mis aportes al historial de aportes y usar un destino de impacto publico si ese es el proposito.

### UX-03 — Media: catalogo sin estado navegable

- Confirmado en navegador: pulsar Catalogo desde /explorar cambia la vista pero conserva /explorar; al recargar, initialMode vuelve al feed.
- `frontend/src/features/public/social-feed/ExploreSocialFeedPage.tsx:223`. Los filtros de categoria tambien son estado local.
- Mejora: usar la ruta /explorar/campanas y parametros para modo, busqueda y filtros; preservar volver/avanzar y permitir compartir resultados.

### UX-04 — Media: dialogo de creacion sin gestion de foco ni Escape

- Confirmado: abrir + deja el foco en el boton de fondo y Escape no cierra el dialogo. `CreateChoiceModal.tsx` tiene aria-modal pero carece de gestion de foco y teclado.
- Mejora: mover foco al abrir, contener Tab dentro, Escape para cerrar y restaurar foco al disparador. Evitar que lectores/teclado interactuen con el contenido detras.
- Evidencia visual: [modal movil](engagement/evidence/modal-mobile.png).

### UX-05 — Media: zoom restringido y navegacion con botones

- `frontend/index.html:6` incluye maximum-scale=1.0. Retirarlo para permitir ampliacion donde el navegador aplica esa restriccion.
- Header, Footer y router usan botones para navegar: se pierde abrir en nueva pestana/copiar enlace y semantica de links. Migrar navegacion a anchors con href y reservar botones para acciones.
- Agregar titulo por pantalla, foco al encabezado tras navegacion y enlace para saltar al contenido. Se observo el mismo titulo de documento en las pantallas visitadas.

### UX-06 — Media: mensajes de confianza y contenido no siempre respaldados

- El detalle usa Creador Verificado como texto fijo (`frontend/src/features/campaigns/components/CampaignDetailView.tsx:288`), y titulos ambientales para una campana de salud. Separar identidad verificada, campana revisada y resultados de impacto comprobados, con estado real y explicacion.
- La portada de la campana de brigadas medicas muestra accesorios electronicos: revisar imagenes de demostracion y evitar que terminen como contenido final.
- Como funciona promete liberacion por hitos y reportes ambientales; Para creadores ofrece asesoria y red de empresas. Verificar que esos servicios existan antes de presentarlos como disponibles.
- FAQ presenta tarjeta/QR/transferencia como medios de pago normales, mientras el checkout informa simulacion. Hacer visible el modo demo desde la comunicacion de pagos.
- El registro no ofrece acceso visible a terminos o aviso de privacidad. Definir informacion y consentimiento de producto, uso y retencion de documentos de identidad; esto es una tarea de producto pendiente, no una conclusion legal de esta auditoria.

### UX-07 — Media: peso inicial y consistencia visual

- Build real: JS principal 773.03 kB (204.70 kB gzip), CSS 316.29 kB (50.88 kB gzip). Vite advierte chunk mayor a 500 kB. AppRouter importa todos los dominios de forma estatica.
- Mejora: carga diferida por pantalla/rol para admin, finanzas y asistente; separar CSS y optimizar imagenes. No se midieron Core Web Vitals ni tiempos de red movil.
- Conservar la identidad verde, la claridad de las tarjetas de proyecto y la mascota para estados concretos. Simplificar el exceso de etiquetas en mayusculas y mensajes decorativos; dar prioridad a meta, fecha real, monto, verificacion y accion siguiente.
- Mantener una escala tipografica y nombres coherentes: proyecto/campana, historia/avance, aporte/donacion. En movil el contenido es legible en las vistas revisadas, pero falta validar 360px, escritorio y teclado en todos los flujos privados.

## Rutas y cobertura

El inventario detallado de las 65 operaciones y sus resultados esta en [matriz de API](rutas-api.md). Probar que una ruta devuelve 401 sin sesion no verifica propiedad de recursos entre dos usuarios autenticados.

| Area frontend | Rutas canonicas | Cobertura de esta revision |
|---|---|---|
| Publico | /, /explorar, /explorar/campanas, /campanas, /proyectos/:id | Inicio, feed, cambio de catalogo y detalle en navegador; resto en router/API |
| Confianza | /como-funciona, /para-creadores, /verificacion, /preguntas-frecuentes, /terminos | Informativas y terminos en navegador; secciones en codigo |
| Acceso | /login, /registro, /recuperar-password | Formularios en navegador y codigo; sin crear cuentas ni enviar correo |
| Creador | /creador, /creador/proyectos, /creador/verificacion, /creador/crear?id= | Router, permisos y casos de uso; no recorrido autenticado completo |
| Patrocinio | /patrocinador, /apoyar/:id?aporte= | Router, API, reglas y pasarela; sin cobros ni cambios en base |
| Cuenta/equipos | /perfil, /organizaciones, /organizaciones/unirse?codigo= | Codigo y reproducciones aisladas de autorizacion/invitaciones |
| Administracion | /admin?menu= | Barrera anonima en navegador/API, controladores y tests; sin acciones administrativas |
| Errores | /403, /404 | 404 en navegador y resolucion de acceso en codigo |

## Validacion realizada

- Frontend: bun run build correcto; advertencia de tamano de chunk.
- Frontend lint: falla con 21 errores y 2 advertencias existentes (efectos con setState, pureza de render, exports de fast refresh, tipos any y dependencias de hooks). No se desactivaron reglas ni se modificaron componentes. Priorizar estas correcciones como calidad del codigo, sin equiparar cada aviso a una vulnerabilidad.
- Backend: 29 suites, 253 tests correctos mediante pnpm test -- --runInBand.
- Cinco comprobaciones aisladas del reproductor: cuatro fallos de seguridad y pasarela QR simulada. Ejecutar desde raiz con `node docs/auditoria-2026-10-26/offline-checks.cjs`; requiere backend compilado y dependencias instaladas. No usa la base ni correo.
- 19 comprobaciones iniciales de lectura, 65 operaciones en matriz con cuerpo vacio/IDs invalidos, y 4 comprobaciones adicionales de CORS/token. Las llamadas publicas leen la base configurada; no se hicieron mutaciones persistentes.
- Resumen de matriz: 7 respuestas 200, 6 respuestas 400, 50 respuestas 401, 2 respuestas 500.
- Prisma aviso al arrancar de desajuste entre CLI 6.4.1 y cliente generado 6.19.3. Alinear versiones y lockfile para hacer el arranque reproducible.

## Orden recomendado de trabajo

1. Corregir recuperacion y logs de secretos; invitaciones, permisos y roles de organizaciones. Agregar regresiones HTTP autenticadas con dos cuentas sobre base aislada.
2. Unificar DTOs de perfil, validacion de IDs y politica de sesion; probar estados 400/401/403/404 y propiedad por recurso.
3. Corregir fechas/CTA de campanas, navegacion por rol, catalogo persistente y modales accesibles.
4. Completar pagos reales solo con modo de despliegue seguro; revisar promesas de confianza y politica de documentos.
5. Dividir bundles y recorrer con cuentas de prueba todos los paneles, escritorio y movil. Mantener una matriz rol/ruta/accion como regresion.

Referencias de criterio: [OWASP Authorization](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) y [OWASP Forgot Password](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html). Los hallazgos especificos proceden del codigo y las pruebas locales, no de una lista de vulnerabilidades de terceros.
