export interface ActivityFormValues {
  name: string;
  description: string;
  startDate: string;
  endDate: string;
}

export interface BudgetFormValues {
  category: string;
  concept: string;
  amount: string;
}

/** Must match `BUDGET_CATEGORIES` in the backend plan validation rules. */
export const BUDGET_CATEGORY_OPTIONS = [
  'Materiales',
  'Mano de obra',
  'Equipamiento',
  'Logística',
  'Servicios',
  'Capacitación',
  'Difusión',
  'Otros',
] as const;

export const MAX_BUDGET_CONCEPT_LENGTH = 300;

export type RewardQuantityMode = 'limited' | 'unlimited';

export interface RewardFormValues {
  title: string;
  description: string;
  minimumContribution: string;
  quantityMode: RewardQuantityMode;
  availableQuantity: string;
  estimatedDelivery: string;
}

export type FormErrors<T> = Partial<Record<keyof T, string>>;

export const EMPTY_ACTIVITY_FORM: ActivityFormValues = {
  name: '',
  description: '',
  startDate: '',
  endDate: '',
};

export const EMPTY_BUDGET_FORM: BudgetFormValues = {
  category: '',
  concept: '',
  amount: '',
};

export const EMPTY_REWARD_FORM: RewardFormValues = {
  title: '',
  description: '',
  minimumContribution: '',
  quantityMode: 'limited',
  availableQuantity: '',
  estimatedDelivery: '',
};

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function parsePositiveNumber(raw: string): number | null {
  if (raw.trim() === '') return null;
  const value = Number(raw);
  return Number.isFinite(value) && value > 0 ? value : null;
}

/**
 * Today's date in the user's local time zone as YYYY-MM-DD. Built from local
 * date parts on purpose: `toISOString()` is UTC and shifts the day near midnight.
 */
export function todayIsoDate(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

const LA_PAZ_DATE_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/La_Paz',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Today's date on the America/La_Paz calendar, the one the API uses for rewards. */
export function todayLaPazIsoDate(): string {
  return LA_PAZ_DATE_FORMATTER.format(new Date());
}

function hasAtMostTwoDecimals(raw: string): boolean {
  return /^\d+(\.\d{1,2})?$/.test(raw.trim());
}

function isValidIsoDate(value: string): boolean {
  const match = ISO_DATE_PATTERN.exec(value);
  if (!match) return false;
  const [, year, month, day] = match.map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function validateActivity(values: ActivityFormValues): FormErrors<ActivityFormValues> {
  const errors: FormErrors<ActivityFormValues> = {};
  if (!values.name.trim()) {
    errors.name = 'Indica el nombre de la actividad o fase.';
  }
  if (!values.startDate) {
    errors.startDate = 'Indica la fecha de inicio.';
  }
  if (!values.endDate) {
    errors.endDate = 'Indica la fecha de fin.';
  } else if (values.startDate && values.endDate < values.startDate) {
    errors.endDate = 'La fecha de fin no puede ser anterior al inicio.';
  }
  return errors;
}

export function validateBudgetItem(values: BudgetFormValues): FormErrors<BudgetFormValues> {
  const errors: FormErrors<BudgetFormValues> = {};
  if (!(BUDGET_CATEGORY_OPTIONS as readonly string[]).includes(values.category)) {
    errors.category = 'Elige la categoría del gasto.';
  }
  if (!values.concept.trim()) {
    errors.concept = 'Indica el concepto del gasto.';
  }
  const amount = parsePositiveNumber(values.amount);
  if (amount === null) {
    errors.amount = 'El monto debe ser mayor a 0.';
  } else if (Math.round(amount * 100) !== amount * 100) {
    errors.amount = 'El monto admite como máximo 2 decimales.';
  }
  return errors;
}

/**
 * `savedDelivery` is the date already stored when editing: keeping it unchanged
 * is allowed even if it is now in the past; a new date must not be.
 */
export function validateReward(
  values: RewardFormValues,
  savedDelivery: string | null = null,
): FormErrors<RewardFormValues> {
  const errors: FormErrors<RewardFormValues> = {};
  if (!values.title.trim()) {
    errors.title = 'Indica el título de la recompensa.';
  } else if (values.title.trim().length > 120) {
    errors.title = 'El título no puede exceder 120 caracteres.';
  }
  if (!values.description.trim()) {
    errors.description = 'Describe qué recibirá el patrocinador.';
  } else if (values.description.trim().length > 500) {
    errors.description = 'La descripción no puede exceder 500 caracteres.';
  }
  if (parsePositiveNumber(values.minimumContribution) === null) {
    errors.minimumContribution = 'El aporte mínimo debe ser mayor a 0.';
  } else if (!hasAtMostTwoDecimals(values.minimumContribution)) {
    errors.minimumContribution = 'El aporte mínimo admite como máximo dos decimales.';
  }
  if (values.quantityMode === 'limited') {
    const quantity = parsePositiveNumber(values.availableQuantity);
    if (quantity === null || !Number.isInteger(quantity)) {
      errors.availableQuantity = 'Los cupos deben ser un número entero mayor a 0.';
    }
  }
  if (!values.estimatedDelivery) {
    errors.estimatedDelivery = 'Indica la fecha estimada de entrega.';
  } else if (!isValidIsoDate(values.estimatedDelivery)) {
    errors.estimatedDelivery = 'Indica una fecha válida.';
  } else if (
    values.estimatedDelivery !== savedDelivery &&
    values.estimatedDelivery < todayLaPazIsoDate()
  ) {
    errors.estimatedDelivery = 'La fecha de entrega no puede ser anterior a hoy.';
  }
  return errors;
}

export function hasErrors<T>(errors: FormErrors<T>): boolean {
  return Object.values(errors).some(Boolean);
}

/** UUID v4: reward ids are sent to the API so a retried create is not duplicated. */
export function createLocalId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = Math.floor(Math.random() * 16);
    return (char === 'x' ? random : (random & 0x3) | 0x8).toString(16);
  });
}

const DATE_FORMATTER = new Intl.DateTimeFormat('es-BO', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'UTC',
});

export function formatIsoDate(value: string): string {
  return value ? DATE_FORMATTER.format(new Date(`${value}T00:00:00Z`)) : '—';
}

export function formatRewardQuantity(quantity: number | null): string {
  if (quantity === null) return 'Ilimitado';
  return `${quantity} ${quantity === 1 ? 'unidad' : 'unidades'}`;
}

export function formatBob(amount: number): string {
  return `Bs. ${new Intl.NumberFormat('es-BO', { maximumFractionDigits: 2 }).format(amount)}`;
}
