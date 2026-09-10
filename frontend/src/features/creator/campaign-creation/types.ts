export type CampaignTypeValue = 'donation' | 'reward' | 'presale';

export type CampaignCategoryValue =
  | 'social'
  | 'ambiental'
  | 'productivo'
  | 'educacion'
  | 'salud'
  | 'cultura'
  | 'otro';

export type WizardStep = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export interface CampaignCreationDraft {
  campaignType: CampaignTypeValue | null;
  title: string;
  category: CampaignCategoryValue | null;
  location: string;
  shortSummary: string;
  coverImage: File | null;
}

export const CAMPAIGN_TYPE_OPTIONS: ReadonlyArray<{
  value: CampaignTypeValue;
  title: string;
  description: string;
}> = [
  {
    value: 'donation',
    title: 'Donación',
    description: 'Aportes de apoyo directo, sin retorno material.',
  },
  {
    value: 'reward',
    title: 'Recompensa',
    description: 'Aportes a cambio de retribuciones o experiencias.',
  },
  {
    value: 'presale',
    title: 'Preventa',
    description: 'Compra anticipada para financiar la producción inicial.',
  },
];

export const CAMPAIGN_CATEGORY_OPTIONS: ReadonlyArray<{
  value: CampaignCategoryValue;
  label: string;
}> = [
  { value: 'social', label: 'Social' },
  { value: 'ambiental', label: 'Medio ambiente' },
  { value: 'productivo', label: 'Productivo' },
  { value: 'educacion', label: 'Educación' },
  { value: 'salud', label: 'Salud' },
  { value: 'cultura', label: 'Cultura' },
  { value: 'otro', label: 'Otro' },
];

export const WIZARD_NAV_ITEMS: ReadonlyArray<{
  step: WizardStep;
  id: string;
  label: string;
}> = [
  { step: 2, id: 'information', label: 'Información' },
  { step: 3, id: 'story', label: 'Historia e impacto' },
  { step: 4, id: 'plan', label: 'Plan y presupuesto' },
  { step: 5, id: 'funding', label: 'Financiamiento' },
  { step: 6, id: 'rewards', label: 'Recompensas' },
  { step: 7, id: 'verification', label: 'Verificación' },
  { step: 8, id: 'review', label: 'Revisión' },
];

export const SHORT_SUMMARY_MAX_LENGTH = 160;
export const COVER_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const COVER_IMAGE_ACCEPT = 'image/jpeg,image/png';
export const TOTAL_WIZARD_STEPS = 8;
