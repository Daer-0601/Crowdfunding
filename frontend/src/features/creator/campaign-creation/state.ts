import {
  MAX_GOAL_AMOUNT,
  MIN_GOAL_AMOUNT,
  SHORT_SUMMARY_MAX_LENGTH,
  type CampaignCreationDraft,
  type WizardStep,
} from './types.ts';

export const INITIAL_CAMPAIGN_DRAFT: CampaignCreationDraft = {
  campaignType: null,
  title: '',
  category: null,
  location: '',
  shortSummary: '',
  coverImage: null,
  fundingModel: null,
  goalAmount: null,
};

export function canProceedStep1(draft: CampaignCreationDraft): boolean {
  return draft.campaignType !== null;
}

export function canProceedStep2(draft: CampaignCreationDraft): boolean {
  return (
    draft.title.trim().length > 0 &&
    draft.category !== null &&
    draft.location.trim().length > 0 &&
    draft.shortSummary.trim().length > 0 &&
    draft.shortSummary.trim().length <= SHORT_SUMMARY_MAX_LENGTH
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

export function getStepCompletionPercent(step: WizardStep): number {
  return Math.round((step / 8) * 1000) / 10;
}
