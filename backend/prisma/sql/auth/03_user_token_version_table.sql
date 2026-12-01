-- Tabla auxiliar: el rol de app no es owner de public.users, así que no puede
-- ALTER TABLE users. Esta tabla sí se puede crear con el rol de aplicación.
-- Ejecutar en entorno controlado (QA/local), nunca improvisar en AlwaysData
-- compartida sin acuerdo del DB Master.

BEGIN;

CREATE TABLE IF NOT EXISTS public.user_token_version (
  user_id UUID PRIMARY KEY,
  version INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMIT;
