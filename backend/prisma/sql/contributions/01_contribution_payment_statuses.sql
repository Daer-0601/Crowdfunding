-- Estados de integridad financiera para aportes.
-- Ejecutar en QA/local con el propietario del tipo contribution_status.
-- NO ejecutar improvisadamente en AlwaysData compartida sin acuerdo del DB Master.
--
-- processing     → claim de cobro (evita cargos duplicados)
-- refund_pending → reembolso solicitado, sin confirmacion de pasarela
-- refund_failed  → pasarela no confirmo; pendiente de reintento/conciliacion
--
-- Tras aplicar: pnpm exec prisma generate && reiniciar el backend.

DO $$ BEGIN
  ALTER TYPE public.contribution_status ADD VALUE 'processing';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TYPE public.contribution_status ADD VALUE 'refund_pending';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TYPE public.contribution_status ADD VALUE 'refund_failed';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
