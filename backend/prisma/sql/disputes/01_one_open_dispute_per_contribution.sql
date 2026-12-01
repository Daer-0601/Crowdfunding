-- Integridad de disputas: como maximo un caso abierto/in_review por aporte.
-- Ejecutar en QA/local con el propietario de public.disputes.
-- NO ejecutar improvisadamente en AlwaysData compartida sin acuerdo del DB Master.
--
-- La restriccion es parcial: permite historial de casos resueltos/rechazados
-- sobre el mismo contribution_id.

BEGIN;

CREATE UNIQUE INDEX IF NOT EXISTS uq_disputes_one_open_per_contribution
  ON public.disputes (contribution_id)
  WHERE contribution_id IS NOT NULL
    AND status IN ('open', 'in_review');

COMMIT;
