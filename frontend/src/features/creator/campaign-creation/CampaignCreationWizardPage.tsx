import { useCallback, useState } from 'react';
import { DashboardLayout } from '../../../shared/index.ts';
import { StepCampaignType } from './steps/StepCampaignType.tsx';
import { StepGeneralInfo } from './steps/StepGeneralInfo.tsx';
import { StepUnavailable } from './steps/StepUnavailable.tsx';
import { StepFunding } from './steps/StepFunding.tsx';
import { INITIAL_CAMPAIGN_DRAFT } from './state.ts';
import type {
  CampaignCreationDraft,
  CampaignTypeValue,
  WizardStep,
} from './types.ts';
import './CampaignCreationWizardPage.css';

export interface CampaignCreationWizardPageProps {
  onExit: () => void;
  onNavigate?: (itemId: string) => void;
}

export function CampaignCreationWizardPage({
  onExit,
  onNavigate,
}: CampaignCreationWizardPageProps) {
  const [currentStep, setCurrentStep] = useState<WizardStep>(1);
  const [draft, setDraft] = useState<CampaignCreationDraft>(INITIAL_CAMPAIGN_DRAFT);

  const patchDraft = useCallback((patch: Partial<CampaignCreationDraft>) => {
    setDraft((previous) => ({ ...previous, ...patch }));
  }, []);

  const handleHeaderNavigate = (itemId: string) => {
    if (itemId === 'panel') {
      onExit();
      return;
    }
    onNavigate?.(itemId);
  };

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <StepCampaignType
            draft={draft}
            onChangeType={(value: CampaignTypeValue) => patchDraft({ campaignType: value })}
            onContinue={() => setCurrentStep(2)}
            onBack={onExit}
          />
        );
      case 2:
        return (
          <StepGeneralInfo
            draft={draft}
            onChange={patchDraft}
            onPrevious={() => setCurrentStep(1)}
            onNext={() => setCurrentStep(3)}
          />
        );
      case 3:
        return (
          <StepUnavailable
            step={3}
            onPrevious={() => setCurrentStep(2)}
            onNext={() => setCurrentStep(4)}
          />
        );
      case 4:
        return (
          <StepUnavailable
            step={4}
            onPrevious={() => setCurrentStep(3)}
            onNext={() => setCurrentStep(5)}
          />
        );
      case 5:
      case 6:
      case 7:
      case 8:
        return (
          <StepFunding
            draft={draft}
            onChange={patchDraft}
            onPrevious={() => setCurrentStep(4)}
            onNext={() => undefined}
          />
        );
    }
  };

  return (
    <DashboardLayout
      variant="creator"
      activeItem="my-projects"
      userName="Creador"
      onNavigate={handleHeaderNavigate}
    >
      <div className="campaign-creation-wizard">{renderCurrentStep()}</div>
    </DashboardLayout>
  );
}
