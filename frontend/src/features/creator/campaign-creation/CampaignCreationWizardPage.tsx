import { useCallback, useEffect, useRef, useState } from 'react';
import { DashboardLayout } from '../../../shared/index.ts';
import { campaignsApi } from '../../../shared/api/index.ts';
import { useAuth } from '../../auth/context/useAuth.ts';
import { StepCampaignType } from './steps/StepCampaignType.tsx';
import { StepGeneralInfo } from './steps/StepGeneralInfo.tsx';
import { StepStoryImpact } from './steps/StepStoryImpact.tsx';
import { StepPlanBudget } from './steps/StepPlanBudget.tsx';
import { StepFunding } from './steps/StepFunding.tsx';
import { StepRewards } from './steps/StepRewards.tsx';
import { StepKycStatus } from './steps/StepKycStatus.tsx';
import { StepFinalReview } from './steps/StepFinalReview.tsx';
import { INITIAL_CAMPAIGN_DRAFT, INITIAL_PLANNING_DRAFT } from './state.ts';
import {
  buildCreateCampaignRequest,
  buildUpdateCampaignRequest,
} from './buildCreateCampaignRequest.ts';
import { mapCampaignCreateError } from './mapCampaignCreateError.ts';
import { mapCampaignResponseToDraft } from './mapCampaignResponseToDraft.ts';
import { buildSavePlanRequest, mapPlanResponseToPlanning } from './planMapping.ts';
import type {
  CampaignCreationDraft,
  CampaignPlanningDraft,
  CampaignTypeValue,
  WizardStep,
} from './types.ts';
import './CampaignCreationWizardPage.css';

export interface CampaignCreationWizardPageProps {
  campaignId?: string | null;
  onExit: () => void;
  onNavigate?: (itemId: string) => void;
  onLogout?: () => void;
}

export function CampaignCreationWizardPage({
  campaignId = null,
  onExit,
  onNavigate,
  onLogout,
}: CampaignCreationWizardPageProps) {
  const { user } = useAuth();
  const [currentStep, setCurrentStep] = useState<WizardStep>(1);
  const [draft, setDraft] = useState<CampaignCreationDraft>(INITIAL_CAMPAIGN_DRAFT);
  const [planning, setPlanning] = useState<CampaignPlanningDraft>(INITIAL_PLANNING_DRAFT);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [isPlanDirty, setIsPlanDirty] = useState(false);
  const [createdCampaignId, setCreatedCampaignId] = useState<string | null>(campaignId);
  const [campaignStatus, setCampaignStatus] = useState<string | null>(null);
  const [coverImageUrl, setCoverImageUrl] = useState<string | null>(null);
  const [coverCleared, setCoverCleared] = useState(false);
  const [isLoadingCampaign, setIsLoadingCampaign] = useState(Boolean(campaignId));
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<
    'created' | 'updated' | 'submitted' | null
  >(null);
  const submitLockRef = useRef(false);

  useEffect(() => {
    if (!campaignId) {
      return;
    }

    let cancelled = false;

    void (async () => {
      try {
        const [campaign, plan] = await Promise.all([
          campaignsApi.getById(campaignId),
          campaignsApi.getPlan(campaignId),
        ]);
        if (cancelled) {
          return;
        }
        setDraft(mapCampaignResponseToDraft(campaign));
        setPlanning((previous) => ({ ...previous, ...mapPlanResponseToPlanning(plan) }));
        setIsPlanDirty(false);
        setCreatedCampaignId(campaign.id);
        setCampaignStatus(campaign.status);
        setCoverImageUrl(campaign.coverImageUrl);
        setCoverCleared(false);
        setIsDirty(false);
        setLoadError(null);
        setCurrentStep(
          campaign.status === 'draft' || campaign.status === 'changes_requested' ? 2 : 8,
        );
      } catch (error) {
        if (!cancelled) {
          setLoadError(mapCampaignCreateError(error));
        }
      } finally {
        if (!cancelled) {
          setIsLoadingCampaign(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [campaignId]);

  const patchDraft = useCallback((patch: Partial<CampaignCreationDraft>) => {
    setDraft((previous) => ({ ...previous, ...patch }));
    if (patch.coverImage) {
      setCoverCleared(false);
    }
    setIsDirty(true);
    setSaveFeedback(null);
  }, []);

  const patchPlanning = useCallback((patch: Partial<CampaignPlanningDraft>) => {
    setPlanning((previous) => ({ ...previous, ...patch }));
    if (patch.activities || patch.budgetItems) {
      setIsPlanDirty(true);
      setSaveFeedback(null);
    }
  }, []);

  const hasUnsavedChanges = isDirty || isPlanDirty;

  const handleHeaderNavigate = (itemId: string) => {
    if (itemId === 'panel') {
      onExit();
      return;
    }
    onNavigate?.(itemId);
  };

  const isEditableStatus =
    !campaignStatus ||
    campaignStatus === 'draft' ||
    campaignStatus === 'changes_requested';

  const persistDraftIfNeeded = async (): Promise<string | null> => {
    const savedCampaignId = await persistCampaignIfNeeded();
    if (!savedCampaignId || !isPlanDirty) {
      return savedCampaignId;
    }

    const savedPlan = await campaignsApi.savePlan(savedCampaignId, buildSavePlanRequest(planning));
    setPlanning((previous) => ({ ...previous, ...mapPlanResponseToPlanning(savedPlan) }));
    setIsPlanDirty(false);
    setSaveFeedback((previous) => previous ?? 'updated');
    return savedCampaignId;
  };

  const persistCampaignIfNeeded = async (): Promise<string | null> => {
    if (createdCampaignId && !isDirty) {
      return createdCampaignId;
    }

    let nextCoverUrl = coverImageUrl;
    const newCoverFile = draft.coverImage;
    if (newCoverFile) {
      nextCoverUrl = await campaignsApi.uploadCoverImage(newCoverFile);
      setCoverImageUrl(nextCoverUrl);
      setCoverCleared(false);
      setDraft((previous) => ({ ...previous, coverImage: null }));
    }

    const coverOptions = newCoverFile
      ? { coverImageUrl: nextCoverUrl as string }
      : coverCleared
        ? { coverImageUrl: null, clearCover: true as const }
        : {};

    if (createdCampaignId) {
      const payload = buildUpdateCampaignRequest(draft, coverOptions);
      if (!payload) {
        setSubmitError('Revisa la información ingresada.');
        return null;
      }
      const updated = await campaignsApi.update(createdCampaignId, payload);
      setCreatedCampaignId(updated.id);
      setCampaignStatus(updated.status);
      setCoverImageUrl(updated.coverImageUrl);
      setCoverCleared(false);
      setSaveFeedback('updated');
      setIsDirty(false);
      return updated.id;
    }

    const payload = buildCreateCampaignRequest(draft, coverOptions);
    if (!payload) {
      setSubmitError('Revisa la información ingresada.');
      return null;
    }
    const created = await campaignsApi.create(payload);
    setCreatedCampaignId(created.id);
    setCampaignStatus(created.status);
    setCoverImageUrl(created.coverImageUrl);
    setCoverCleared(false);
    setSaveFeedback('created');
    setIsDirty(false);
    return created.id;
  };

  const handleSaveCampaign = async (): Promise<string | null> => {
    if (!isEditableStatus) {
      setSubmitError('Esta campaña ya no se puede editar como borrador.');
      return null;
    }

    if (submitLockRef.current || isSubmitting) {
      return null;
    }

    submitLockRef.current = true;
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      return await persistDraftIfNeeded();
    } catch (error) {
      setSubmitError(mapCampaignCreateError(error));
      return null;
    } finally {
      submitLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleSubmitReview = async () => {
    if (!isEditableStatus) {
      setSubmitError('Esta campaña ya no se puede enviar a revisión.');
      return;
    }
    if (submitLockRef.current || isSubmitting) {
      return;
    }

    submitLockRef.current = true;
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const campaignId = await persistDraftIfNeeded();
      if (!campaignId) {
        return;
      }

      const submitted = await campaignsApi.submitReview(campaignId);
      setCreatedCampaignId(submitted.id);
      setCampaignStatus(submitted.status);
      setSaveFeedback('submitted');
      setIsDirty(false);
    } catch (error) {
      setSubmitError(mapCampaignCreateError(error));
    } finally {
      submitLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  const renderCurrentStep = () => {
    if (isLoadingCampaign) {
      return <p>Cargando campaña…</p>;
    }
    if (loadError) {
      return (
        <div>
          <p role="alert">{loadError}</p>
          <button type="button" onClick={onExit}>
            Volver al panel
          </button>
        </div>
      );
    }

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
            existingCoverImageUrl={coverCleared ? null : coverImageUrl}
            onChange={patchDraft}
            onClearExistingCover={() => {
              setCoverImageUrl(null);
              setCoverCleared(true);
              setIsDirty(true);
              setSaveFeedback(null);
            }}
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
          <StepPlanBudget
            planning={planning}
            goalAmount={draft.goalAmount}
            onChange={patchPlanning}
            onPrevious={() => setCurrentStep(3)}
            onNext={() => setCurrentStep(5)}
          />
        );
      case 5:
        return (
          <StepFunding
            draft={draft}
            onChange={patchDraft}
            onPrevious={() => setCurrentStep(4)}
            onNext={() => setCurrentStep(6)}
            onSubmit={() => {
              void handleSaveCampaign();
            }}
            isSubmitting={isSubmitting}
            createdCampaignId={createdCampaignId}
            submitError={submitError}
            isDirty={hasUnsavedChanges}
            saveFeedback={saveFeedback === 'submitted' ? null : saveFeedback}
            disableEdit={!isEditableStatus}
          />
        );
      case 6:
        return (
          <StepRewards
            campaignType={draft.campaignType}
            rewards={planning.rewards}
            onChange={patchPlanning}
            onChangeCampaignType={() => setCurrentStep(1)}
            onPrevious={() => setCurrentStep(5)}
            onNext={() => setCurrentStep(7)}
          />
        );
      case 7:
        return (
          <StepKycStatus
            kycStatus={user?.kycStatus}
            onPrevious={() => setCurrentStep(6)}
            onNext={() => setCurrentStep(8)}
          />
        );
      case 8:
        return (
          <StepFinalReview
            draft={draft}
            planning={planning}
            campaignStatus={campaignStatus}
            kycStatus={user?.kycStatus}
            coverImageUrl={coverImageUrl}
            isSubmitting={isSubmitting}
            isDirty={hasUnsavedChanges}
            createdCampaignId={createdCampaignId}
            submitError={submitError}
            saveFeedback={saveFeedback}
            onPrevious={() => setCurrentStep(7)}
            onSaveDraft={() => {
              void handleSaveCampaign();
            }}
            onSubmitReview={() => {
              void handleSubmitReview();
            }}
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
