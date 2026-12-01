# Correcciones de seguridad de Brotar

Fecha: 2026-10-26. Agente: Codex. Esta entrega corresponde a la primera ronda de correcciones del informe inicial, no a una certificacion general de seguridad.

## Commits

- 90877dd: landing narrativo, movimiento y acceso movil.
- 552ea3e: recuperacion segura, politica de credenciales, sesiones y perfil.
- 63b76ff: pertenencia a organizaciones, invitaciones y roles.
- fd3df18: validacion de IDs y cabeceras de API.
- 89fa81b: limites explicitos para pagos simulados en produccion.

## Estado por hallazgo

| Hallazgo inicial | Cambio | Verificacion |
|---|---|---|
| SEC-01: union por codigo generico | Invitacion HMAC SHA-256 ligada a organizacion y vencimiento maximo de siete dias. Se rechazan prefijos, NIT, UUID y firmas alteradas. Consulta exacta y alta idempotente sin modificar roles existentes. | Pruebas de firma, alteracion, vencimiento, codigos antiguos y union valida con persistencia ficticia. |
| SEC-02: consulta sin membresia | GetOrganizationById exige membresia. Solo propietario/admin recibe codigo y enlace. Un miembro puede leer su equipo, sin invitacion. | Pruebas de no miembro, ausencia de solicitante, miembro y propietario. |
| SEC-03: asignacion de owner | Lista de roles permitidos en DTO y caso de uso. Solo propietario administra a otros administradores; se protegen propietario y ultimo propietario. | Pruebas negativas de DTO, caso de uso y escalamiento de administrador. |
| SEC-04: recuperacion cambia clave inmediatamente | Solicitar enlace no altera la clave. Se crea token aleatorio de 256 bits, solo su hash SHA-256 queda almacenado y expira a los 15 minutos. Confirmacion consume token y cambia credencial en una transaccion. | Regresiones con dobles en memoria: solicitud, expiracion, consumo, perdida de carrera del mismo token y cambio autenticado. |
| SEC-05: claves en logs | Ya no se generan ni envian contrasenas temporales. Proveedor SMTP sin configurar omite cuerpos y enlaces; se evitan errores SMTP completos. Interpolaciones HTML de correos escapadas. | Tests de salida HTML y de ausencia de enlace/contenido sensible en logs. |
| SEC-06: perfil sin DTO | DTO tipado con whitelist, tipos y limites; validacion de avatar; nueva clave minimo ocho caracteres y maximo 72 bytes coherente con bcrypt. | Pruebas DTO, campos adicionales, clave debil y UTF-8; build. |
| SEC-07: sesiones validas tras cambiar clave | JWT incluye una version HMAC de la credencial actual. Cambiar/restablecer clave invalida JWT previos. Tokens de formato anterior se rechazan. | Tests de credencial anterior, token legado, estado activo y roles de base. |
| API-01: UUID malformado devuelve 500 | ParseUUIDPipe en recompensas, resumen de aportes y parametros de organizaciones. | Las dos rutas publicas regresan HTTP 400. |
| API-02: cabeceras | X-Powered-By retirado; X-Content-Type-Options=nosniff y Referrer-Policy=no-referrer. Bearer invalido ya no se degrada a anonimo en guard opcional. | HTTP de desarrollo y test de guard. No se verifica aqui la configuracion del proxy de produccion. |
| PROD-01: simulacion implicita en produccion | Produccion necesita PAYMENTS_MODE=demo expresamente; modo live desconocido no cae silenciosamente en simulacion. | Tests de produccion sin modo, demo explicita y modo live no implementado. |

## Flujo de recuperacion implementado

1. POST /auth/forgot-password devuelve respuesta generica. Una cuenta activa puede recibir un enlace; hay un enfriamiento por cuenta de un minuto ademas del limite por IP.
2. El token se envia en el fragmento del enlace /recuperar-password#token=...; no en parametros enviados al servidor ni cabeceras Referer.
3. La pantalla conserva el token solo en memoria y lo retira de la URL. El usuario introduce y confirma la nueva clave; el formulario llama POST /auth/reset-password.
4. La confirmacion valida vencimiento/consumo, guarda el nuevo hash e invalida otros enlaces pendientes en la misma transaccion. El consumo condicional impide que el mismo token confirme dos cambios concurrentes.
5. El usuario vuelve a iniciar sesion; sus JWT anteriores fallan al contrastarlos con la credencial actual. Un cambio autenticado de clave tambien invalida enlaces pendientes.

No se solicito ningun correo de una cuenta existente ni se restablecieron claves reales durante este trabajo. La tabla password_reset_tokens ya existe: se verificaron por consulta de metadatos los permisos SELECT, INSERT y UPDATE de la cuenta configurada. No se requirieron migraciones ni se escribieron registros de negocio desde las herramientas.

## Compatibilidad y despliegue

- Las sesiones anteriores a este cambio necesitan volver a iniciar sesion.
- Los codigos BROTAR-XXXXXX y enlaces antiguos ya no funcionan. Propietarios/admins pueden copiar invitaciones nuevas; enlaces nuevos usan #invite para no transmitir el codigo al servidor de paginas. El formulario conserva compatibilidad con pegar un codigo completo.
- ORGANIZATION_INVITE_SECRET es opcional; si no se define, se usa JWT_SECRET con un proposito criptografico separado. Rotar el secreto de invitaciones invalida las firmas anteriores. Todavia no hay revocacion individual por equipo ni invitaciones de un uso.
- En produccion, PAYMENTS_MODE=demo habilita deliberadamente una demostracion; no convierte el simulador en cobro real. SMTP y FRONTEND_URL deben configurarse correctamente para entregar enlaces de recuperacion.

## Validacion final

- Backend: 36 suites y 283 tests pasan, frente a 253 tests iniciales. Las pruebas de concurrencia de recuperacion usan dobles de persistencia con consumo condicional; no sustituyen una prueba de carreras sobre PostgreSQL aislado.
- Backend: nest build correcto; oxlint sin errores, cuatro advertencias previas ajenas a estas correcciones.
- Frontend: build correcto. ESLint de recuperacion, cliente auth y validacion compartida correcto. El lint global ya tenia errores pendientes en otros componentes; no se declara corregido.
- HTTP local: siete comprobaciones correctas, sin modificaciones persistentes. Evidencia: [security-fixes-http.json](engagement/evidence/security-fixes-http.json).
- UI: solicitud de enlace y rechazo de enlace malformado inspeccionados; fragmento retirado de la URL. No se introdujeron contrasenas reales ni se enviaron correos.

## Pendientes y limites

- Recorrido real de correo y confirmacion sobre cuentas de prueba en una base aislada; matriz autenticada completa por rol y pruebas de carreras en PostgreSQL.
- JWT mantiene duracion de siete dias y almacenamiento del lado del cliente en localStorage. Logout no revoca individualmente una copia robada del token; se mejoro revocacion por cambio de clave, no todo el ciclo de sesiones.
- El enfriamiento de solicitudes de recuperacion no es una cuota atomica distribuida por cuenta; solicitudes simultaneas pueden generar mas de un enlace. Ninguna de ellas invalida la clave actual. Definir limpieza/retencion de tokens vencidos y proteccion distribuida segun despliegue.
- Rotacion individual/revocacion de invitaciones por equipo, transferencia explicita de propiedad y pruebas concurrentes de disolucion/permisos.
- Revisar retencion y acceso a logs historicos: eliminar secretos de nuevos logs no borra registros anteriores.
- No hay pasarela de cobro real, webhooks ni reembolsos integrados; no utilizar este modo demo como procesamiento de dinero real.
- Falta revision de dependencias/CVE, CSP/proxy/Swagger de produccion y auditoria integral de archivos y politicas de documentos. No se afirma que el resto de la web este libre de vulnerabilidades.
