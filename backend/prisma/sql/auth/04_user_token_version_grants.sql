-- Permisos de aplicacion para user_token_version.
-- Ejecuta el propietario de la tabla. Ajusta roles segun AlwaysData.

BEGIN;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_token_version
  TO greenbit, greenbit_edu, greenbit_andres, greenbit_joe, greenbit_alex;

COMMIT;
