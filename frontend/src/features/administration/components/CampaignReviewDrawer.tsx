import type { FC, ReactNode } from 'react';
import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ImageOff,
  MapPin,
  ShieldCheck,
  Sprout,
  X,
  XCircle,
} from 'lucide-react';
import {
  campaignsApi,
  type CampaignResponse,
  type CampaignStatus,
} from '../../../shared/api/campaignsApi.ts';
import { formatCurrency, formatPercentage } from '../../../shared/index.ts';
import { getApiErrorMessage } from '../../auth/utils/getApiErrorMessage.ts';
import { CAMPAIGN_STATUS_LABELS } from '../../campaigns/campaignStatusLabels.ts';
import {
  CAMPAIGN_CATEGORY_OPTIONS,
  CAMPAIGN_TYPE_OPTIONS,
  FUNDING_MODEL_OPTIONS,
} from '../../creator/campaign-creation/types.ts';

export interface CampaignReviewDrawerProps {
  campaign: CampaignResponse;
  onClose: () => void;
  onCampaignUpdated: (updated: CampaignResponse) => void;
  onQueueShouldRefresh: () => void;
}

type ReviewAction = 'approve' | 'requestChanges' | 'reject' | 'publish';

interface ConfirmState {
  action: ReviewAction;
  title: string;
  message: string;
  confirmLabel: string;
  tone: 'approve' | 'requires_docs' | 'reject' | 'publish';
}

function labelOf(
  options: ReadonlyArray<{ value: string; label?: string; title?: string }>,
  value: string | null | undefined,
): string {
  if (!value) return '—';
  const found = options.find((o) => o.value === value);
  return found?.label ?? found?.title ?? value;
}

function CampaignStatusBadge({ status }: { status: string }) {
  const label = CAMPAIGN_STATUS_LABELS[status] ?? status;
  return <span className={`campaign-status-badge status-${status}`}>{label}</span>;
}

function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="detail-field-item">
      <span className="field-label">
        <span>{label}</span>
      </span>
      <span className="field-value">{value || '—'}</span>
    </div>
  );
}

function TextBlock({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="campaign-review-text-block">
      <h4>{label}</h4>
      <p>{value?.trim() ? value : 'Sin información registrada.'}</p>
    </div>
  );
}

export const CampaignReviewDrawer: FC<CampaignReviewDrawerProps> = ({
  campaign: initialCampaign,
  onClose,
  onCampaignUpdated,
  onQueueShouldRefresh,
}) => {
  const [campaign, setCampaign] = useState(initialCampaign);
  const [isActing, setIsActing] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmState | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (confirmDialog) {
        setConfirmDialog(null);
      } else {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, confirmDialog]);

  const status = campaign.status as CampaignStatus | string;

  const openConfirm = (action: ReviewAction) => {
    const map: Record<ReviewAction, ConfirmState> = {
      approve: {
        action: 'approve',
        title: 'Aprobar campaña',
        message:
          'Esta campaña pasará al estado aprobado y podrá continuar al proceso de publicación.',
        confirmLabel: 'Aprobar',
        tone: 'approve',
      },
      requestChanges: {
        action: 'requestChanges',
        title: 'Solicitar cambios',
        message:
          'El estado cambiará a Cambios solicitados. El creador deberá corregir y volver a enviar la campaña. No se persisten comentarios de revisión en el sistema actual.',
        confirmLabel: 'Solicitar cambios',
        tone: 'requires_docs',
      },
      reject: {
        action: 'reject',
        title: 'Rechazar campaña',
        message: 'Esta acción marcará la campaña como rechazada.',
        confirmLabel: 'Rechazar',
        tone: 'reject',
      },
      publish: {
        action: 'publish',
        title: 'Publicar campaña',
        message:
          'La campaña quedará visible públicamente en la plataforma con estado publicada.',
        confirmLabel: 'Publicar',
        tone: 'publish',
      },
    };
    setConfirmDialog(map[action]);
  };

  const executeAction = async () => {
    if (!confirmDialog || isActing) return;
    const { action } = confirmDialog;
    setConfirmDialog(null);
    setIsActing(true);
    setError(null);
    setFeedback(null);

    try {
      let updated: CampaignResponse;
      if (action === 'approve') {
        updated = await campaignsApi.approve(campaign.id);
        setFeedback('Campaña aprobada correctamente.');
      } else if (action === 'reject') {
        updated = await campaignsApi.reject(campaign.id);
        setFeedback('Campaña rechazada correctamente.');
      } else if (action === 'requestChanges') {
        updated = await campaignsApi.requestChanges(campaign.id);
        setFeedback('Se solicitaron cambios al creador.');
      } else {
        updated = await campaignsApi.publish(campaign.id);
        setFeedback('Campaña publicada correctamente.');
      }
      setCampaign(updated);
      onCampaignUpdated(updated);
      onQueueShouldRefresh();
    } catch (err) {
      setError(getApiErrorMessage(err, 'No se pudo completar la acción.'));
    } finally {
      setIsActing(false);
    }
  };

  const progressLabel = formatPercentage(campaign.currentAmount, campaign.goalAmount);

  return (
    <>
      <div className="slide-over-backdrop" onClick={onClose}>
        <aside
          className="slide-over-panel campaign-review-panel"
          onClick={(e) => e.stopPropagation()}
          aria-label="Revisión de campaña"
        >
          <div className="slide-over-header campaign-review-header">
            <div className="campaign-review-header-main">
              <div className="campaign-review-header-icon" aria-hidden>
                <Sprout size={22} />
              </div>
              <div>
                <h2 className="user-header-name">{campaign.title}</h2>
                <div className="user-header-tags">
                  <CampaignStatusBadge status={status} />
                  <span className="campaign-meta-chip">
                    {labelOf(CAMPAIGN_CATEGORY_OPTIONS, campaign.category)}
                  </span>
                  <span className="campaign-meta-chip">
                    {labelOf(CAMPAIGN_TYPE_OPTIONS, campaign.campaignType)}
                  </span>
                </div>
                {campaign.location ? (
                  <span className="user-header-email campaign-location-line">
                    <MapPin size={13} />
                    {campaign.location}
                  </span>
                ) : null}
              </div>
            </div>
            <button
              type="button"
              className="drawer-close-btn"
              onClick={onClose}
              title="Cerrar panel (Esc)"
            >
              <X size={20} />
            </button>
          </div>

          {feedback ? (
            <div className="drawer-alert-banner">
              <CheckCircle2 size={16} />
              <span>{feedback}</span>
            </div>
          ) : null}
          {error ? (
            <div className="drawer-alert-banner drawer-alert-banner--error" role="alert">
              <AlertTriangle size={16} />
              <span>{error}</span>
            </div>
          ) : null}

          <div className="slide-over-body campaign-review-body">
            <section className="campaign-review-section">
              <div className="detail-section-title">Portada</div>
              {campaign.coverImageUrl ? (
                <div className="campaign-review-cover">
                  <img src={campaign.coverImageUrl} alt={`Portada de ${campaign.title}`} />
                </div>
              ) : (
                <div className="campaign-review-cover campaign-review-cover--empty">
                  <ImageOff size={28} />
                  <span>Sin imagen de portada</span>
                </div>
              )}
            </section>

            <section className="campaign-review-section">
              <div className="detail-section-title">Información general</div>
              <div className="detail-field-list">
                <Field label="Título" value={campaign.title} />
                <Field label="Resumen" value={campaign.shortSummary} />
                <Field
                  label="Categoría"
                  value={labelOf(CAMPAIGN_CATEGORY_OPTIONS, campaign.category)}
                />
                <Field
                  label="Tipo de campaña"
                  value={labelOf(CAMPAIGN_TYPE_OPTIONS, campaign.campaignType)}
                />
                <Field label="Ubicación" value={campaign.location} />
                <Field
                  label="ID propietario"
                  value={<code className="campaign-owner-id">{campaign.ownerUserId}</code>}
                />
                <Field
                  label="Actualizado"
                  value={new Date(campaign.updatedAt).toLocaleString('es-BO')}
                />
              </div>
            </section>

            <section className="campaign-review-section">
              <div className="detail-section-title">Historia e impacto</div>
              <TextBlock label="Problema" value={campaign.problem} />
              <TextBlock label="Solución" value={campaign.solution} />
              <TextBlock label="Beneficiarios" value={campaign.beneficiaries} />
              <TextBlock label="Impacto esperado" value={campaign.expectedImpact} />
              <TextBlock label="Indicadores de impacto" value={campaign.impactIndicators} />
            </section>

            <section className="campaign-review-section">
              <div className="detail-section-title">Financiamiento</div>
              <div className="detail-field-list">
                <Field
                  label="Meta"
                  value={formatCurrency(campaign.goalAmount, campaign.currency || 'BOB')}
                />
                <Field
                  label="Recaudado"
                  value={formatCurrency(campaign.currentAmount, campaign.currency || 'BOB')}
                />
                <Field label="Progreso" value={`${progressLabel}%`} />
                <Field
                  label="Modelo"
                  value={labelOf(
                    FUNDING_MODEL_OPTIONS.map((o) => ({ value: o.value, title: o.title })),
                    campaign.fundingModel,
                  )}
                />
                <Field label="Moneda" value={campaign.currency || 'BOB'} />
                <Field
                  label="Inicio"
                  value={
                    campaign.startDate
                      ? new Date(campaign.startDate).toLocaleDateString('es-BO')
                      : null
                  }
                />
                <Field
                  label="Fin"
                  value={
                    campaign.endDate
                      ? new Date(campaign.endDate).toLocaleDateString('es-BO')
                      : null
                  }
                />
              </div>
            </section>

            <section className="campaign-review-section">
              <div className="detail-section-title">Estado</div>
              <div className="campaign-review-status-card">
                <CampaignStatusBadge status={status} />
                {status === 'changes_requested' ? (
                  <p>Esperando correcciones del creador.</p>
                ) : null}
                {status === 'rejected' ? (
                  <p>La campaña fue rechazada y no admite más acciones de revisión.</p>
                ) : null}
                {status === 'published' ? (
                  <p>La campaña ya está publicada en la plataforma.</p>
                ) : null}
                {status === 'approved' ? (
                  <p>Aprobada. Lista para publicación.</p>
                ) : null}
                {status === 'pending_review' ? (
                  <p>Pendiente de evaluación administrativa.</p>
                ) : null}
              </div>
            </section>

            <section className="campaign-review-section campaign-review-decision">
              <div className="detail-section-title">Decisión de revisión</div>

              {status === 'pending_review' ? (
                <div className="campaign-decision-grid">
                  <div className="audit-decision-card approve">
                    <div className="decision-header">
                      <div className="decision-icon-badge approve">
                        <ShieldCheck size={18} />
                      </div>
                      <div className="decision-title-block">
                        <h4>Aprobar campaña</h4>
                        <p>Habilita la campaña para el proceso de publicación.</p>
                      </div>
                    </div>
                    <div className="decision-action-wrap">
                      <button
                        type="button"
                        className="audit-btn btn-approve-solid"
                        disabled={isActing}
                        onClick={() => openConfirm('approve')}
                      >
                        Aprobar campaña
                      </button>
                    </div>
                  </div>

                  <div className="audit-decision-card request-docs">
                    <div className="decision-header">
                      <div className="decision-icon-badge request-docs">
                        <Clock size={18} />
                      </div>
                      <div className="decision-title-block">
                        <h4>Solicitar cambios</h4>
                        <p>Devuelve la campaña al creador para correcciones.</p>
                      </div>
                    </div>
                    <div className="decision-action-wrap">
                      <button
                        type="button"
                        className="audit-btn btn-request-docs-solid"
                        disabled={isActing}
                        onClick={() => openConfirm('requestChanges')}
                      >
                        Solicitar cambios
                      </button>
                    </div>
                  </div>

                  <div className="audit-decision-card reject">
                    <div className="decision-header">
                      <div className="decision-icon-badge reject">
                        <XCircle size={18} />
                      </div>
                      <div className="decision-title-block">
                        <h4>Rechazar campaña</h4>
                        <p>Marca la campaña como rechazada de forma definitiva en este flujo.</p>
                      </div>
                    </div>
                    <div className="decision-action-wrap">
                      <button
                        type="button"
                        className="audit-btn btn-reject-outline"
                        disabled={isActing}
                        onClick={() => openConfirm('reject')}
                      >
                        Rechazar campaña
                      </button>
                    </div>
                  </div>
                </div>
              ) : null}

              {status === 'approved' ? (
                <div className="campaign-decision-grid">
                  <div className="audit-decision-card approve is-current">
                    <div className="decision-header">
                      <div className="decision-icon-badge approve">
                        <ShieldCheck size={18} />
                      </div>
                      <div className="decision-title-block">
                        <h4>Publicar campaña</h4>
                        <p>Hace visible la campaña para el público en Brotar.</p>
                      </div>
                    </div>
                    <div className="decision-action-wrap">
                      <button
                        type="button"
                        className="audit-btn btn-approve-solid"
                        disabled={isActing}
                        onClick={() => openConfirm('publish')}
                      >
                        {isActing ? 'Publicando…' : 'Publicar campaña'}
                      </button>
                    </div>
                  </div>
                </div>
              ) : null}

              {status !== 'pending_review' && status !== 'approved' ? (
                <div className="campaign-review-readonly-note">
                  No hay acciones disponibles para este estado.
                </div>
              ) : null}
            </section>
          </div>

          <div className="slide-over-footer" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="action-btn secondary btn-close-drawer" onClick={onClose}>
              Cerrar panel
            </button>
          </div>
        </aside>
      </div>

      {confirmDialog ? (
        <div
          className="kyc-confirm-dialog-backdrop"
          onClick={() => (isActing ? undefined : setConfirmDialog(null))}
        >
          <div className="kyc-confirm-dialog-card" onClick={(e) => e.stopPropagation()}>
            <div className="confirm-header-row">
              <div
                className={`confirm-icon-box ${
                  confirmDialog.tone === 'publish' ? 'approve' : confirmDialog.tone
                }`}
              >
                {confirmDialog.tone === 'approve' || confirmDialog.tone === 'publish' ? (
                  <ShieldCheck size={24} />
                ) : null}
                {confirmDialog.tone === 'requires_docs' ? <AlertTriangle size={24} /> : null}
                {confirmDialog.tone === 'reject' ? <XCircle size={24} /> : null}
              </div>
              <div className="confirm-title-wrap">
                <h3 className="confirm-title">{confirmDialog.title}</h3>
                <p className="confirm-message">{confirmDialog.message}</p>
              </div>
            </div>
            <div className="confirm-actions-row">
              <button
                type="button"
                className="confirm-btn cancel"
                disabled={isActing}
                onClick={() => setConfirmDialog(null)}
              >
                Cancelar
              </button>
              <button
                type="button"
                className={`confirm-btn submit ${
                  confirmDialog.tone === 'publish' ? 'approve' : confirmDialog.tone
                }`}
                disabled={isActing}
                onClick={() => void executeAction()}
              >
                {isActing ? 'Procesando…' : confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
};
