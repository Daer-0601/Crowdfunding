import type { FC } from 'react';
import { useEffect, useState } from 'react';
import { Card, Button, DashboardLayout, formatCurrency } from '../../shared/index.ts';
import { campaignsApi, type CampaignResponse } from '../../shared/api/campaignsApi.ts';
import { useAuth } from '../auth/context/useAuth.ts';
import { KycStatusBanner } from '../kyc/components/KycStatusBanner.tsx';
import { KycSubmissionWizard } from '../kyc/components/KycSubmissionWizard.tsx';
import { getApiErrorMessage } from '../auth/utils/getApiErrorMessage.ts';
import {
  CampaignDetailView,
} from '../campaigns/components/CampaignDetailView.tsx';
import { CAMPAIGN_STATUS_LABELS } from '../campaigns/campaignStatusLabels.ts';

export interface CreatorDashboardPageProps {
  onCreateProject?: () => void;
  onContinueCampaign?: (campaignId: string) => void;
  onViewCampaign?: (campaignId: string) => void;
  onNavigate?: (itemId: string) => void;
  onLogout?: () => void;
}

export const CreatorDashboardPage: FC<CreatorDashboardPageProps> = ({
  onCreateProject,
  onContinueCampaign,
  onViewCampaign,
  onNavigate,
  onLogout,
}) => {
  const { user } = useAuth();
  const [isKycWizardOpen, setIsKycWizardOpen] = useState(false);
  const [campaigns, setCampaigns] = useState<CampaignResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<CampaignResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const data = await campaignsApi.getMine();
        if (!cancelled) {
          setCampaigns(data);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(getApiErrorMessage(err, 'No se pudieron cargar tus campañas.'));
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const openDetail = async (campaignId: string) => {
    setDetailLoading(true);
    setDetailError(null);
    try {
      const full = await campaignsApi.getById(campaignId);
      setSelectedDetail(full);
    } catch (err) {
      setDetailError(getApiErrorMessage(err, 'No se pudo cargar el detalle.'));
    } finally {
      setDetailLoading(false);
    }
  };

  const canContinue = (status: string) =>
    status === 'draft' || status === 'changes_requested';

  return (
    <DashboardLayout
      variant="creator"
      activeItem="panel"
      userName={user?.fullName ?? 'Creador'}
      onNavigate={onNavigate}
      onLogout={onLogout}
    >
      <div className="feature-page dashboard-page">
        <div className="dashboard-header">
          <div>
            <h1 className="page-title">Mis proyectos</h1>
            <p className="page-subtitle">
              Gestiona borradores, revisiones y campañas publicadas.
            </p>
          </div>
          <Button size="md" variant="primary" onClick={onCreateProject}>
            + Crear Nuevo Proyecto
          </Button>
        </div>

        <KycStatusBanner onStartKyc={() => setIsKycWizardOpen(true)} />

        <div className="dashboard-section">
          <h3>Tus campañas</h3>

          {isLoading ? <p className="meta-text">Cargando campañas…</p> : null}
          {error ? <p className="meta-text" role="alert">{error}</p> : null}
          {!isLoading && !error && campaigns.length === 0 ? (
            <Card padding="lg">
              <p className="meta-text">Aún no tienes campañas. Crea tu primer proyecto.</p>
            </Card>
          ) : null}

          {!isLoading &&
            campaigns.map((campaign) => {
              const currency = campaign.currency || 'BOB';
              return (
                <Card key={campaign.id} padding="lg" className="project-row-card">
                  <div className="project-row">
                    <div>
                      <h4>{campaign.title}</h4>
                      <p className="meta-text">
                        {campaign.category} · Estado:{' '}
                        {CAMPAIGN_STATUS_LABELS[campaign.status] ?? campaign.status}
                        {' · '}
                        Meta: {formatCurrency(campaign.goalAmount, currency)} · Recaudado:{' '}
                        {formatCurrency(campaign.currentAmount, currency)}
                        {campaign.updatedAt
                          ? ` · Actualizado: ${new Date(campaign.updatedAt).toLocaleDateString('es-BO')}`
                          : ''}
                      </p>
                    </div>
                    <div className="row-actions">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void openDetail(campaign.id)}
                      >
                        Ver
                      </Button>
                      {canContinue(campaign.status) ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => onContinueCampaign?.(campaign.id)}
                        >
                          {campaign.status === 'changes_requested'
                            ? 'Corregir'
                            : 'Continuar creación'}
                        </Button>
                      ) : null}
                      {campaign.status === 'pending_review' ? (
                        <Button size="sm" variant="outline" disabled>
                          En revisión
                        </Button>
                      ) : null}
                      {campaign.status === 'published' ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => onViewCampaign?.(campaign.id)}
                        >
                          Ver publicada
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </Card>
              );
            })}
        </div>

        {detailLoading ? <p className="meta-text">Cargando detalle…</p> : null}
        {detailError ? (
          <p className="meta-text" role="alert">
            {detailError}
          </p>
        ) : null}
        {selectedDetail ? (
          <CampaignDetailView
            campaign={selectedDetail}
            variant="panel"
            onBack={() => setSelectedDetail(null)}
            onPrimaryAction={
              canContinue(selectedDetail.status)
                ? () => onContinueCampaign?.(selectedDetail.id)
                : selectedDetail.status === 'published'
                  ? () => onViewCampaign?.(selectedDetail.id)
                  : undefined
            }
            primaryActionLabel={
              canContinue(selectedDetail.status)
                ? selectedDetail.status === 'changes_requested'
                  ? 'Corregir en wizard'
                  : 'Continuar creación'
                : selectedDetail.status === 'published'
                  ? 'Abrir vista pública'
                  : undefined
            }
          />
        ) : null}

        <KycSubmissionWizard
          isOpen={isKycWizardOpen}
          onClose={() => setIsKycWizardOpen(false)}
        />
      </div>
    </DashboardLayout>
  );
};
