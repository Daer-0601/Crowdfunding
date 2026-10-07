import type { FC } from 'react';
import { useEffect, useState } from 'react';
import { Card, Button, formatCurrency } from '../../shared/index.ts';
import { contributionsApi } from '../../shared/api/contributionsApi.ts';
import { useAuth } from '../auth/context/useAuth.ts';
import { KycStatusBanner } from '../kyc/components/KycStatusBanner.tsx';
import { KycSubmissionWizard } from '../kyc/components/KycSubmissionWizard.tsx';
import { MyContributionsPanel } from '../contributions/index.ts';

export interface SponsorDashboardPageProps {
  onLogout?: () => void;
  onOpenCampaign?: (campaignId: string) => void;
  onResumeCheckout?: (campaignId: string, contributionId: string) => void;
  onExplore?: () => void;
}

interface SponsorTotals {
  contributed: number;
  projects: number;
  contributions: number;
  currency: string;
}

export const SponsorDashboardPage: FC<SponsorDashboardPageProps> = ({
  onLogout,
  onOpenCampaign,
  onResumeCheckout,
  onExplore,
}) => {
  const { user } = useAuth();
  const [isKycWizardOpen, setIsKycWizardOpen] = useState<boolean>(false);
  const [totals, setTotals] = useState<SponsorTotals | null>(null);

  /** Las metricas se calculan sobre los aportes confirmados del patrocinador. */
  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const confirmed = await contributionsApi.listMine({ status: 'confirmed', limit: 50 });
        if (cancelled) return;

        const campaigns = new Set(confirmed.items.map((item) => item.campaignId));
        setTotals({
          contributed: confirmed.items.reduce((sum, item) => sum + item.amount, 0),
          projects: campaigns.size,
          contributions: confirmed.total,
          currency: confirmed.items[0]?.currency ?? 'BOB',
        });
      } catch {
        // El panel sigue siendo util sin las metricas; "Mis aportes" muestra
        // su propio error si la API no responde.
        if (!cancelled) setTotals(null);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="feature-page dashboard-page">
      <div className="dashboard-header">
        <div>
          <h1 className="page-title">Panel de Patrocinador</h1>
          <p className="page-subtitle">
            Hola {user?.fullName ?? 'patrocinador'}. Revisa los proyectos que apoyas y el estado de
            tus aportes.
          </p>
        </div>
        <div className="row-actions">
          {onExplore ? (
            <Button size="md" variant="primary" onClick={onExplore}>
              Explorar proyectos
            </Button>
          ) : null}
          {onLogout ? (
            <Button size="md" variant="outline" onClick={onLogout}>
              Cerrar sesión
            </Button>
          ) : null}
        </div>
      </div>

      {/* KYC Status & Submission Banner */}
      <KycStatusBanner onStartKyc={() => setIsKycWizardOpen(true)} />

      <div className="dashboard-metrics">
        <Card padding="md" variant="flat">
          <span className="metric-label">Total Aportado</span>
          <span className="metric-value">
            {totals ? formatCurrency(totals.contributed, totals.currency) : '—'}
          </span>
        </Card>
        <Card padding="md" variant="flat">
          <span className="metric-label">Proyectos Apoyados</span>
          <span className="metric-value">{totals ? totals.projects : '—'}</span>
        </Card>
        <Card padding="md" variant="flat">
          <span className="metric-label">Aportes Confirmados</span>
          <span className="metric-value">{totals ? totals.contributions : '—'}</span>
        </Card>
      </div>

      <MyContributionsPanel
        onOpenCampaign={onOpenCampaign}
        onResumeCheckout={onResumeCheckout}
      />

      {/* KYC Wizard Modal */}
      <KycSubmissionWizard
        isOpen={isKycWizardOpen}
        onClose={() => setIsKycWizardOpen(false)}
      />
    </div>
  );
};
