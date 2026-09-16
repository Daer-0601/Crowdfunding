import type { FC } from 'react';
import { useEffect, useState } from 'react';
import { Card, Button, DashboardLayout, formatCurrency } from '../../shared/index.ts';
import { campaignsApi, type CampaignResponse } from '../../shared/api/campaignsApi.ts';
import { useAuth } from '../auth/context/useAuth.ts';
import { KycStatusBanner } from '../kyc/components/KycStatusBanner.tsx';
import { KycSubmissionWizard } from '../kyc/components/KycSubmissionWizard.tsx';
import { getApiErrorMessage } from '../auth/utils/getApiErrorMessage.ts';

export interface CreatorDashboardPageProps {
  onCreateProject?: () => void;
  onContinueCampaign?: (campaignId: string) => void;
  onNavigate?: (itemId: string) => void;
  onLogout?: () => void;
}

const STATUS_LABELS: Record<string, string> = {
  draft: 'Borrador',
  pending_review: 'En revisión',
  approved: 'Aprobada',
  changes_requested: 'Cambios solicitados',
  rejected: 'Rechazada',
  published: 'Publicada',
  completed: 'Completada',
  cancelled: 'Cancelada',
};

export const CreatorDashboardPage: FC<CreatorDashboardPageProps> = ({
  onCreateProject,
  onContinueCampaign,
  onNavigate,
  onLogout,
}) => {
  const { user } = useAuth();
  const [isKycWizardOpen, setIsKycWizardOpen] = useState(false);
  const [campaigns, setCampaigns] = useState<CampaignResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<CampaignResponse | null>(null);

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
            campaigns.map((campaign) => (
              <Card key={campaign.id} padding="lg" className="project-row-card">
                <div className="project-row">
                  <div>
                    <h4>{campaign.title}</h4>
                    <p className="meta-text">
                      {campaign.category} · Estado:{' '}
                      {STATUS_LABELS[campaign.status] ?? campaign.status}
                      {' · '}
                      Meta: {formatCurrency(campaign.goalAmount)} · Recaudado:{' '}
                      {formatCurrency(campaign.currentAmount)}
                      {campaign.updatedAt
                        ? ` · Actualizado: ${new Date(campaign.updatedAt).toLocaleDateString('es-BO')}`
                        : ''}
                    </p>
                  </div>
                  <div className="row-actions">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setSelectedDetail(campaign)}
                    >
                      Ver detalle
                    </Button>
                    {canContinue(campaign.status) ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => onContinueCampaign?.(campaign.id)}
                      >
                        Continuar creación
                      </Button>
                    ) : null}
                    {campaign.status === 'pending_review' ? (
                      <Button size="sm" variant="outline" disabled>
                        En revisión
                      </Button>
                    ) : null}
                  </div>
                </div>
              </Card>
            ))}
        </div>

        {selectedDetail ? (
          <Card padding="lg">
            <div className="dashboard-header">
              <div>
                <h3>{selectedDetail.title}</h3>
                <p className="meta-text">
                  Estado: {STATUS_LABELS[selectedDetail.status] ?? selectedDetail.status}
                </p>
                <p className="meta-text">{selectedDetail.shortSummary}</p>
              </div>
              <Button size="sm" variant="tertiary" onClick={() => setSelectedDetail(null)}>
                Cerrar
              </Button>
            </div>
          </Card>
        ) : null}

        <KycSubmissionWizard
          isOpen={isKycWizardOpen}
          onClose={() => setIsKycWizardOpen(false)}
        />
      </div>
    </DashboardLayout>
  );
};
