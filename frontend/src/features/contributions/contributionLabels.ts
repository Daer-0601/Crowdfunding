import type {
  ContributionStatus,
  ContributionType,
} from '../../shared/api/contributionsApi.ts';

/** Montos sugeridos del checkout, en la moneda de la campana. */
export const SUGGESTED_AMOUNTS = [50, 100, 250, 500];

/** Minimo de plataforma para aportes sin recompensa; con recompensa rige su propio minimo. */
export const MIN_DONATION_AMOUNT = 10;

/** Formato decimal simple: rechaza notacion exponencial y mas de dos decimales. */
export function isTwoDecimalAmount(raw: string): boolean {
  return /^\d+(\.\d{1,2})?$/.test(raw.trim());
}

export const contributionTypeLabels: Record<ContributionType, string> = {
  donation: 'Donación',
  reward: 'Recompensa',
  presale: 'Preventa',
};

export const contributionStatusLabels: Record<ContributionStatus, string> = {
  pending: 'Pendiente de pago',
  confirmed: 'Confirmado',
  expired: 'Expirado',
  failed: 'Pago rechazado',
  refunded: 'Reembolsado',
  cancelled: 'Cancelado',
};

export const contributionStatusTone: Record<ContributionStatus, string> = {
  pending: 'warning',
  confirmed: 'success',
  expired: 'neutral',
  failed: 'error',
  refunded: 'review',
  cancelled: 'neutral',
};

export function formatMoney(amount: number, currency = 'BOB'): string {
  const prefix = currency === 'BOB' ? 'Bs.' : currency;
  return `${prefix} ${new Intl.NumberFormat('es-BO', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)}`;
}

export function formatDate(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('es-BO', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}
