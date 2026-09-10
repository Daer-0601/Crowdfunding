import { useCallback, useState } from 'react';
import { DashboardLayout } from '../../../shared/index.ts';
import { StepCampaignType } from './steps/StepCampaignType.tsx';
import { StepGeneralInfo } from './steps/StepGeneralInfo.tsx';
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

  return (
    <DashboardLayout
      variant="creator"
      activeItem="my-projects"
      userName="Creador"
      onNavigate={handleHeaderNavigate}
    >
      <div className="campaign-creation-wizard">
        {currentStep === 1 ? (
          <StepCampaignType
            draft={draft}
            onChangeType={(value: CampaignTypeValue) => patchDraft({ campaignType: value })}
            onContinue={() => setCurrentStep(2)}
            onBack={onExit}
          />
        ) : (
          <StepGeneralInfo
            draft={draft}
            onChange={patchDraft}
            onPrevious={() => setCurrentStep(1)}
            onNext={() => undefined}
          />
        )}
      </div>
    </DashboardLayout>
  );
}
