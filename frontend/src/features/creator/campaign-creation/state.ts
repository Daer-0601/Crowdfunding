import {
  MAX_GOAL_AMOUNT,
  MAX_TITLE_LENGTH,
  MIN_GOAL_AMOUNT,
  MIN_SHORT_SUMMARY_LENGTH,
  MIN_TITLE_LENGTH,
  SHORT_SUMMARY_MAX_LENGTH,
  type CampaignCreationDraft,
  type CampaignPlanningDraft,
  type WizardStep,
} from './types.ts';

export const INITIAL_PLANNING_DRAFT: CampaignPlanningDraft = {
  activities: [],
  budgetItems: [],
  rewards: [],
};

export const INITIAL_CAMPAIGN_DRAFT: CampaignCreationDraft = {
  campaignType: null,
  title: '',
  category: null,
  location: '',
  shortSummary: '',
  coverImage: null,
  problem: '',
  solution: '',
  beneficiaries: '',
  expectedImpact: '',
  impactIndicators: '',
  fundingModel: null,
  goalAmount: null,
};

export function canProceedStep1(draft: CampaignCreationDraft): boolean {
  return draft.campaignType !== null;
}

export function canProceedStep2(draft: CampaignCreationDraft): boolean {
  const titleLength = draft.title.trim().length;
  const summaryLength = draft.shortSummary.trim().length;

  return (
    titleLength >= MIN_TITLE_LENGTH &&
    titleLength <= MAX_TITLE_LENGTH &&
    draft.category !== null &&
    draft.location.trim().length > 0 &&
    summaryLength >= MIN_SHORT_SUMMARY_LENGTH &&
    summaryLength <= SHORT_SUMMARY_MAX_LENGTH
  );
}

export function canProceedStep5(draft: CampaignCreationDraft): boolean {
  return (
    draft.fundingModel !== null &&
    draft.goalAmount !== null &&
    draft.goalAmount >= MIN_GOAL_AMOUNT &&
    draft.goalAmount <= MAX_GOAL_AMOUNT
  );
}

export function canCreateCampaign(draft: CampaignCreationDraft): boolean {
  return canProceedStep1(draft) && canProceedStep2(draft) && canProceedStep5(draft);
}

export function getStepCompletionPercent(step: WizardStep): number {
  return Math.round((step / 8) * 1000) / 10;
}
