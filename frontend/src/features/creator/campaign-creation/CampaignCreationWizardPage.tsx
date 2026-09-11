import { useCallback, useRef, useState } from 'react';
import { DashboardLayout } from '../../../shared/index.ts';
import { campaignsApi } from '../../../shared/api/index.ts';
import { useAuth } from '../../auth/context/AuthContext.tsx';
import { StepCampaignType } from './steps/StepCampaignType.tsx';
import { StepGeneralInfo } from './steps/StepGeneralInfo.tsx';
import { StepStoryImpact } from './steps/StepStoryImpact.tsx';
import { StepUnavailable } from './steps/StepUnavailable.tsx';
import { StepFunding } from './steps/StepFunding.tsx';
import { INITIAL_CAMPAIGN_DRAFT } from './state.ts';
import {
  buildCreateCampaignRequest,
  buildUpdateCampaignRequest,
} from './buildCreateCampaignRequest.ts';
import { mapCampaignCreateError } from './mapCampaignCreateError.ts';
import type {
  CampaignCreationDraft,
  CampaignTypeValue,
  WizardStep,
} from './types.ts';
import './CampaignCreationWizardPage.css';

export interface CampaignCreationWizardPageProps {
  onExit: () => void;
  onNavigate?: (itemId: string) => void;
  onLogout?: () => void;
}

export function CampaignCreationWizardPage({
  onExit,
  onNavigate,
  onLogout,
}: CampaignCreationWizardPageProps) {
  const { user } = useAuth();
  const [currentStep, setCurrentStep] = useState<WizardStep>(1);
  const [draft, setDraft] = useState<CampaignCreationDraft>(INITIAL_CAMPAIGN_DRAFT);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [createdCampaignId, setCreatedCampaignId] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<'created' | 'updated' | null>(null);
  const submitLockRef = useRef(false);

  const patchDraft = useCallback((patch: Partial<CampaignCreationDraft>) => {
    setDraft((previous) => ({ ...previous, ...patch }));
    setIsDirty(true);
    setSaveFeedback(null);
  }, []);

  const handleHeaderNavigate = (itemId: string) => {
    if (itemId === 'panel') {
      onExit();
      return;
    }
    onNavigate?.(itemId);
  };

  const handleSaveCampaign = async () => {
    if (submitLockRef.current || isSubmitting) {
      return;
    }

    if (createdCampaignId && !isDirty) {
      return;
    }

    submitLockRef.current = true;
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      if (createdCampaignId) {
        const payload = buildUpdateCampaignRequest(draft);
        if (!payload) {
          setSubmitError('Revisa la información ingresada.');
          return;
        }
        const updated = await campaignsApi.update(createdCampaignId, payload);
        setCreatedCampaignId(updated.id);
        setSaveFeedback('updated');
      } else {
        const payload = buildCreateCampaignRequest(draft);
        if (!payload) {
          setSubmitError('Revisa la información ingresada.');
          return;
        }
        const created = await campaignsApi.create(payload);
        setCreatedCampaignId(created.id);
        setSaveFeedback('created');
      }
      setIsDirty(false);
    } catch (error) {
      setSubmitError(mapCampaignCreateError(error));
    } finally {
      submitLockRef.current = false;
      setIsSubmitting(false);
    }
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
          <StepStoryImpact
            draft={draft}
            onChange={patchDraft}
            onPrevious={() => setCurrentStep(2)}
            onNext={() => setCurrentStep(4)}
          />
        );
      case 4:
        return (
          <StepUnavailable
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
            onSubmit={() => {
              void handleSaveCampaign();
            }}
            isSubmitting={isSubmitting}
            createdCampaignId={createdCampaignId}
            submitError={submitError}
            isDirty={isDirty}
            saveFeedback={saveFeedback}
          />
        );
    }
  };

  return (
    <DashboardLayout
      variant="creator"
      activeItem="my-projects"
      userName={user?.fullName ?? 'Creador'}
      onNavigate={handleHeaderNavigate}
      onLogout={onLogout}
    >
      <div className="campaign-creation-wizard">{renderCurrentStep()}</div>
    </DashboardLayout>
  );
}
