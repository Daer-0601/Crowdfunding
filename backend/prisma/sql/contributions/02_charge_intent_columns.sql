-- Intencion de cobro persistente (FASE 5 B+C).
-- Ejecutar en QA/local con el propietario de public.contributions.
-- NO ejecutar improvisadamente en AlwaysData compartida sin acuerdo del DB Master.
--
-- charge_intent_key     → identificador estable del intento (idempotencia local).
-- charge_dispatched_at  → momento en que se invoco la pasarela; si hay processing
--                         sin gateway_reference y esta columna no es nula, el
--                         resultado del cobro es desconocido (conciliacion manual).

BEGIN;

ALTER TABLE public.contributions
  ADD COLUMN IF NOT EXISTS charge_intent_key TEXT;

ALTER TABLE public.contributions
  ADD COLUMN IF NOT EXISTS charge_dispatched_at TIMESTAMPTZ;

CREATE UNIQUE INDEX IF NOT EXISTS uq_contributions_charge_intent_key
  ON public.contributions (charge_intent_key)
  WHERE charge_intent_key IS NOT NULL;

COMMENT ON COLUMN public.contributions.charge_intent_key IS
  'Clave estable del intento de cobro. No implica cobro confirmado en pasarela.';
COMMENT ON COLUMN public.contributions.charge_dispatched_at IS
  'Marca que se invoco PaymentGatewayPort.charge. Sin gateway_reference posterior = resultado desconocido.';

COMMIT;
