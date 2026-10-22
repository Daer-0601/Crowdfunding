# Estabilidad BD y autenticación

## Contrato de envío a revisión

`POST /campaigns/:id/submit-review`, con Bearer token y sin body. Conserva el DTO de campaña y respuesta 200. Devuelve 404 si no existe, 403 si no pertenece al usuario o si la cuenta no está activa/con KYC `verified`, y 409 si el estado o las recompensas impiden enviarla. El KYC se consulta en BD en cada envío; no se acepta el estado antiguo del JWT. Los borradores siguen permitidos sin KYC aprobado.

La estrategia JWT obtiene rol, KYC y estado actual de la cuenta; cuentas ausentes/inactivas reciben 401. Login no emite tokens a cuentas inactivas.

## SQL por propietario

- `01_updates_grants.sql`: ejecutar con el propietario de updates (`greenbit_joe`). Aplicado el 2026-10-22 y verificados los cuatro privilegios para cada destinatario.
- `02_finance_grants.sql`: ejecutar con el propietario de finanzas (`greenbit_alex`). PENDIENTE: la conexión disponible no pertenece ni puede asumir ese rol. No se puede resolver con una migración ejecutada como `greenbit_joe`.

Ambos scripts son repetibles, transaccionales y no cambian filas ni conceden privilegios a PUBLIC. Para psql: `psql "<conexion del propietario>" -v ON_ERROR_STOP=1 -f <script>`. No guardar la conexión en el repositorio.

Rewards, plan, presupuesto y columnas de revisión ya existen en la BD consultada; no se deben recrear. Rewards ya permite SELECT/INSERT/UPDATE/DELETE a los cuatro roles del equipo. No se aplicaron migraciones destructivas ni seeds.

## Comprobación

Desde backend: `pnpm db:check`. Ejecuta una lectura de todos los campos escalares por modelo, sin imprimir filas ni secretos; termina con código 1 si algún modelo falla. No verifica escrituras ni reemplaza QA funcional. Actualmente pasan 11 modelos y fallan contributions, payment_reconciliations, disbursements, disputes y dispute_messages por permisos.

`pnpm db:generate` regenera Prisma cuando cambia el esquema; hacerlo con los procesos Node detenidos en Windows para evitar bloqueo de la DLL. `pnpm build` solo compila. La instalación local advierte CLI 6.4.1 vs cliente 6.19.3; no se cambiaron versiones ni lockfile en esta tarea.

Pendiente para cerrar el criterio de flujo feliz sin 503: aplicar el script financiero con su propietario, repetir db:check y probar flujos completos de aportes/finanzas. El catálogo y /users/me autenticado respondieron 200 en una instancia temporal local; /users/me sin token respondió 401. No se crearon usuarios, campañas ni aportes en la BD compartida durante ese smoke test.
