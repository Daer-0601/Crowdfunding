import type { FC } from 'react';
import { Card, Button, formatCurrency, formatPercentage } from '../../../shared/index.ts';
import type { CampaignResponse } from '../../../shared/api/campaignsApi.ts';
import { CAMPAIGN_STATUS_LABELS } from '../campaignStatusLabels.ts';

export interface CampaignDetailViewProps {
  campaign: CampaignResponse;
  variant?: 'page' | 'panel';
  onBack?: () => void;
  onPrimaryAction?: () => void;
  primaryActionLabel?: string;
  showSponsorCta?: boolean;
}

export const CampaignDetailView: FC<CampaignDetailViewProps> = ({
  campaign,
  variant = 'page',
  onBack,
  onPrimaryAction,
  primaryActionLabel,
  showSponsorCta = false,
}) => {
  const currency = campaign.currency || 'BOB';
  const progress = formatPercentage(campaign.currentAmount, campaign.goalAmount);
  const statusLabel = CAMPAIGN_STATUS_LABELS[campaign.status] ?? campaign.status;

  return (
    <div className={variant === 'page' ? 'feature-page project-detail-page' : 'campaign-detail-panel'}>
      {onBack ? (
        <div className="back-link">
          <Button variant="ghost" size="sm" onClick={onBack}>
            ← Volver
          </Button>
        </div>
      ) : null}

      <div className="detail-layout">
        <div className="detail-main">
          {campaign.coverImageUrl ? (
            <img
              src={campaign.coverImageUrl}
              alt=""
              className="detail-banner"
              style={{ width: '100%', maxHeight: 280, objectFit: 'cover', borderRadius: 12 }}
            />
          ) : (
            <div className="detail-banner">🌱</div>
          )}

          <h1 className="detail-title">{campaign.title}</h1>
          <p className="detail-meta">
            {campaign.location ? `📍 ${campaign.location} · ` : ''}
            Categoría: {campaign.category} · Tipo: {campaign.campaignType} · Estado: {statusLabel}
          </p>
          {campaign.ownerUserId ? (
            <p className="meta-text">Propietario: {campaign.ownerUserId}</p>
          ) : null}

          <div className="detail-content">
            <h3>Resumen</h3>
            <p>{campaign.shortSummary || 'Sin resumen.'}</p>

            <h3>Historia e impacto</h3>
            <p>
              <strong>Problema:</strong> {campaign.problem || '—'}
            </p>
            <p>
              <strong>Solución:</strong> {campaign.solution || '—'}
            </p>
            <p>
              <strong>Beneficiarios:</strong> {campaign.beneficiaries || '—'}
            </p>
            <p>
              <strong>Impacto esperado:</strong> {campaign.expectedImpact || '—'}
            </p>
            <p>
              <strong>Indicadores:</strong> {campaign.impactIndicators || '—'}
            </p>

            <h3>Financiamiento</h3>
            <p>
              Modelo: {campaign.fundingModel} · Meta:{' '}
              {formatCurrency(campaign.goalAmount, currency)} · Recaudado:{' '}
              {formatCurrency(campaign.currentAmount, currency)} ({progress}%)
            </p>
            {(campaign.startDate || campaign.endDate) && (
              <p>
                Fechas:{' '}
                {campaign.startDate
                  ? new Date(campaign.startDate).toLocaleDateString('es-BO')
                  : '—'}{' '}
                →{' '}
                {campaign.endDate
                  ? new Date(campaign.endDate).toLocaleDateString('es-BO')
                  : '—'}
              </p>
            )}
          </div>
        </div>

        <div className="detail-sidebar">
          <Card padding="lg" className="sponsor-box">
            <div className="sponsor-amount">
              <span className="big-number">
                {formatCurrency(campaign.currentAmount, currency)}
              </span>
              <span className="target-text">
                recaudados de {formatCurrency(campaign.goalAmount, currency)}
              </span>
            </div>
            <div className="sponsor-stats">
              <div>
                <strong>{progress}%</strong>
                <span>Progreso</span>
              </div>
              <div>
                <strong>{statusLabel}</strong>
                <span>Estado</span>
              </div>
            </div>
            {showSponsorCta && campaign.status === 'published' ? (
              <Button size="lg" fullWidth onClick={onPrimaryAction}>
                {primaryActionLabel ?? 'Apoyar este Proyecto'}
              </Button>
            ) : null}
            {!showSponsorCta && onPrimaryAction && primaryActionLabel ? (
              <Button size="lg" fullWidth onClick={onPrimaryAction}>
                {primaryActionLabel}
              </Button>
            ) : null}
          </Card>
        </div>
      </div>
    </div>
  );
};
