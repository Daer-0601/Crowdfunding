import { Button } from '../../../../shared/index.ts';
import { CampaignCreationNav } from '../components/CampaignCreationNav.tsx';
import { CampaignStepProgress } from '../components/CampaignStepProgress.tsx';
import { CampaignPlanBudgetView } from '../../../campaigns/components/CampaignPlanBudgetView.tsx';
import type { CampaignCreationDraft, CampaignPlanningDraft } from '../types.ts';
import {
  CAMPAIGN_CATEGORY_OPTIONS,
  CAMPAIGN_TYPE_OPTIONS,
  FUNDING_MODEL_OPTIONS,
} from '../types.ts';
import { canCreateCampaign } from '../state.ts';
import { formatBob, formatIsoDate, formatRewardQuantity } from '../planningValidation.ts';
import './StepGeneralInfo.css';
import '../components/WizardPanel.css';

export interface StepFinalReviewProps {
  draft: CampaignCreationDraft;
  planning: CampaignPlanningDraft;
  pendingRewardIds: ReadonlySet<string>;
  rewardsLoadError: string | null;
  planLoadError?: string | null;
  campaignStatus: string | null;
  kycStatus?: string | null;
  coverImageUrl?: string | null;
  isSubmitting: boolean;
  isDirty: boolean;
  createdCampaignId: string | null;
  submitError: string | null;
  saveFeedback: 'created' | 'updated' | 'submitted' | null;
  onPrevious: () => void;
  onSaveDraft: () => void;
  onSubmitReview: () => void;
}

function labelOf<T extends string>(
  options: ReadonlyArray<{ value: T; title?: string; label?: string }>,
  value: T | null,
): string {
  if (!value) return 'Sin definir';
  const found = options.find((option) => option.value === value);
  return found?.title ?? found?.label ?? value;
}

export function StepFinalReview({
  draft,
  planning,
  pendingRewardIds,
  rewardsLoadError,
  planLoadError = null,
  campaignStatus,
  kycStatus,
  coverImageUrl,
  isSubmitting,
  isDirty,
  createdCampaignId,
  submitError,
  saveFeedback,
  onPrevious,
  onSaveDraft,
  onSubmitReview,
}: StepFinalReviewProps) {
  const { rewards, activities, budgetItems } = planning;
  const canSubmit =
    canCreateCampaign(draft) &&
    !isSubmitting &&
    (campaignStatus === 'draft' ||
      campaignStatus === 'changes_requested' ||
      campaignStatus === null);

  const readOnlySubmitted =
    campaignStatus === 'pending_review' ||
    campaignStatus === 'approved' ||
    campaignStatus === 'published' ||
    campaignStatus === 'rejected';

  return (
    <section className="step-general-info">
      <CampaignStepProgress step={8} />

      <div className="step-general-info__layout">
        <CampaignCreationNav currentStep={8} />

        <div className="step-general-info__content">
          <header className="step-general-info__header">
            <h1>Revisión final</h1>
            <p>Confirma la información antes de enviar tu campaña a revisión.</p>
          </header>

          <div className="step-general-info__form">
            <section>
              <h3>Tipo</h3>
              <p className="meta-text">
                {labelOf(CAMPAIGN_TYPE_OPTIONS, draft.campaignType)}
              </p>
            </section>

            <section>
              <h3>Información general</h3>
              <p className="meta-text">
                <strong>{draft.title || 'Sin título'}</strong>
                <br />
                Categoría: {labelOf(CAMPAIGN_CATEGORY_OPTIONS, draft.category)}
                <br />
                Ubicación: {draft.location || 'Sin definir'}
                <br />
                Resumen: {draft.shortSummary || 'Sin resumen'}
              </p>
              {coverImageUrl ? (
                <img
                  src={coverImageUrl}
                  alt="Portada de la campaña"
                  style={{ maxWidth: '100%', maxHeight: 180, objectFit: 'cover', borderRadius: 8 }}
                />
              ) : (
                <p className="meta-text">Portada: sin imagen persistida (placeholder).</p>
              )}
            </section>

            <section>
              <h3>Historia e impacto</h3>
              <p className="meta-text">Problema: {draft.problem || '—'}</p>
              <p className="meta-text">Solución: {draft.solution || '—'}</p>
              <p className="meta-text">Beneficiarios: {draft.beneficiaries || '—'}</p>
              <p className="meta-text">Impacto esperado: {draft.expectedImpact || '—'}</p>
              <p className="meta-text">Indicadores: {draft.impactIndicators || '—'}</p>
            </section>

            <section>
              <h3>Plan y presupuesto</h3>
              {planLoadError ? (
                <p className="meta-text" role="alert">
                  {planLoadError} Recupéralo en el paso Plan y presupuesto antes de enviar.
                </p>
              ) : (
                <CampaignPlanBudgetView
                  activities={activities}
                  budgetItems={budgetItems.map((item) => ({
                    id: item.id,
                    category: item.category,
                    description: item.concept,
                    amount: item.amount,
                  }))}
                  goalAmount={draft.goalAmount}
                />
              )}
            </section>

            <section>
              <h3>Financiamiento</h3>
              <p className="meta-text">
                Modelo: {labelOf(FUNDING_MODEL_OPTIONS, draft.fundingModel)}
                <br />
                Meta: {draft.goalAmount != null ? `${draft.goalAmount} BOB` : 'Sin definir'}
              </p>
            </section>

            <section>
              <h3>Recompensas</h3>
              {draft.campaignType !== 'reward' ? (
                <p className="meta-text">
                  No aplica: la campaña es de tipo{' '}
                  {labelOf(CAMPAIGN_TYPE_OPTIONS, draft.campaignType)}.
                </p>
              ) : rewardsLoadError ? (
                <p className="meta-text" role="alert">
                  {rewardsLoadError}
                </p>
              ) : (
                <>
                  {rewards.length === 0 ? (
                    <p className="meta-text">
                      Aún no agregaste recompensas. Necesitas al menos una guardada para enviar la
                      campaña a revisión.
                    </p>
                  ) : (
                    <ul className="wizard-list">
                      {rewards.map((reward) => (
                        <li key={reward.id} className="wizard-item">
                          <div className="wizard-item__head">
                            <p className="wizard-item__title">{reward.title}</p>
                            {pendingRewardIds.has(reward.id) ? (
                              <span className="wizard-chip wizard-chip--pending">Sin guardar</span>
                            ) : null}
                            <span className="wizard-chip">
                              {formatBob(reward.minimumContribution)}
                            </span>
                          </div>
                          <p className="wizard-item__desc">{reward.description}</p>
                          <div className="wizard-item__meta">
                            <div>
                              <span className="wizard-item__meta-label">Cupos</span>
                              <span className="wizard-item__meta-value">
                                {formatRewardQuantity(reward.availableQuantity)}
                              </span>
                            </div>
                            <div>
                              <span className="wizard-item__meta-label">Entrega estimada</span>
                              <span className="wizard-item__meta-value">
                                {formatIsoDate(reward.estimatedDelivery)}
                              </span>
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                  {pendingRewardIds.size > 0 ? (
                    <p className="wizard-note wizard-note--warning">
                      Hay recompensas sin guardar: se guardarán antes de enviar a revisión.
                    </p>
                  ) : null}
                </>
              )}
            </section>

            <section>
              <h3>Verificación KYC</h3>
              <p className="meta-text">Estado actual: {kycStatus ?? 'desconocido'}</p>
            </section>

            {campaignStatus ? (
              <p className="meta-text">Estado de campaña: {campaignStatus}</p>
            ) : null}
          </div>

          <div className="step-general-info__actions">
            <Button variant="tertiary" onClick={onPrevious} disabled={isSubmitting}>
              Atrás
            </Button>
            <div className="step-general-info__actions-right">
              {!readOnlySubmitted ? (
                <>
                  <Button
                    variant="secondary"
                    onClick={onSaveDraft}
                    disabled={isSubmitting || (!!createdCampaignId && !isDirty)}
                  >
                    {isSubmitting ? 'Guardando…' : 'Guardar borrador'}
                  </Button>
                  <Button
                    variant="primary"
                    onClick={onSubmitReview}
                    disabled={!canSubmit}
                  >
                    {isDirty ? 'Guardar y enviar a revisión' : 'Enviar a revisión'}
                  </Button>
                </>
              ) : (
                <Button variant="primary" disabled>
                  Enviada / no editable
                </Button>
              )}
            </div>
          </div>

          {submitError ? (
            <p className="meta-text" role="alert">
              {submitError}
            </p>
          ) : null}
          {saveFeedback === 'submitted' ? (
            <p className="meta-text">Campaña enviada a revisión.</p>
          ) : saveFeedback === 'updated' || saveFeedback === 'created' ? (
            <p className="meta-text">Borrador guardado.</p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
