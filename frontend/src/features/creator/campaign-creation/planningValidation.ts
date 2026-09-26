export interface ActivityFormValues {
  name: string;
  description: string;
  startDate: string;
  endDate: string;
}

export interface BudgetFormValues {
  concept: string;
  amount: string;
}

export interface RewardFormValues {
  title: string;
  minimumContribution: string;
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
  concept: '',
  amount: '',
};

export const EMPTY_REWARD_FORM: RewardFormValues = {
  title: '',
  minimumContribution: '',
  availableQuantity: '',
  estimatedDelivery: '',
};

function parsePositiveNumber(raw: string): number | null {
  if (raw.trim() === '') return null;
  const value = Number(raw);
  return Number.isFinite(value) && value > 0 ? value : null;
}

function currentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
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
  if (!values.concept.trim()) {
    errors.concept = 'Indica el concepto del gasto.';
  }
  if (parsePositiveNumber(values.amount) === null) {
    errors.amount = 'El monto debe ser mayor a 0.';
  }
  return errors;
}

export function validateReward(values: RewardFormValues): FormErrors<RewardFormValues> {
  const errors: FormErrors<RewardFormValues> = {};
  if (!values.title.trim()) {
    errors.title = 'Indica el título de la recompensa.';
  }
  if (parsePositiveNumber(values.minimumContribution) === null) {
    errors.minimumContribution = 'El aporte mínimo debe ser mayor a 0.';
  }
  const quantity = parsePositiveNumber(values.availableQuantity);
  if (quantity === null || !Number.isInteger(quantity)) {
    errors.availableQuantity = 'Los cupos deben ser un número entero mayor a 0.';
  }
  if (!values.estimatedDelivery) {
    errors.estimatedDelivery = 'Indica el mes estimado de entrega.';
  } else if (values.estimatedDelivery < currentMonth()) {
    errors.estimatedDelivery = 'La entrega no puede ser en un mes pasado.';
  }
  return errors;
}

export function hasErrors<T>(errors: FormErrors<T>): boolean {
  return Object.values(errors).some(Boolean);
}

export function createLocalId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

const DATE_FORMATTER = new Intl.DateTimeFormat('es-BO', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'UTC',
});

const MONTH_FORMATTER = new Intl.DateTimeFormat('es-BO', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

export function formatIsoDate(value: string): string {
  return value ? DATE_FORMATTER.format(new Date(`${value}T00:00:00Z`)) : '—';
}

export function formatIsoMonth(value: string): string {
  if (!value) return '—';
  const label = MONTH_FORMATTER.format(new Date(`${value}-01T00:00:00Z`));
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function formatBob(amount: number): string {
  return `Bs. ${new Intl.NumberFormat('es-BO', { maximumFractionDigits: 2 }).format(amount)}`;
}
