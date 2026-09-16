import type { FC } from 'react';
import { useState } from 'react';
import { Card, Button, formatCurrency } from '../../shared/index.ts';
import { useAuth } from '../auth/context/AuthContext.tsx';
import { KycStatusBanner } from '../kyc/components/KycStatusBanner.tsx';
import { KycSubmissionWizard } from '../kyc/components/KycSubmissionWizard.tsx';

export interface SponsorDashboardPageProps {
  onLogout?: () => void;
}

export const SponsorDashboardPage: FC<SponsorDashboardPageProps> = ({ onLogout }) => {
  const { user } = useAuth();
  const [isKycWizardOpen, setIsKycWizardOpen] = useState<boolean>(false);

  return (
    <div className="feature-page dashboard-page">
      <div className="dashboard-header">
        <div>
          <h1 className="page-title">Panel de Patrocinador</h1>
          <p className="page-subtitle">
            Hola {user?.fullName ?? 'patrocinador'}. Revisa el impacto ecológico de tus aportes y los proyectos que apoyas.
          </p>
        </div>
        <div className="row-actions">
          <Button size="md" variant="primary">Descargar Certificado de Impacto</Button>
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
          <span className="metric-value">{formatCurrency(450)}</span>
        </Card>
        <Card padding="md" variant="flat">
          <span className="metric-label">Proyectos Apoyados</span>
          <span className="metric-value">4</span>
        </Card>
        <Card padding="md" variant="flat">
          <span className="metric-label">CO2 Compensado</span>
          <span className="metric-value">1.8 Tons</span>
        </Card>
      </div>

      <div className="dashboard-section">
        <h3>Tus Contribuciones Recientes</h3>
        <Card padding="lg">
          <div className="project-row">
            <div>
              <h4>Reforestación Bosque Nativo Sierra Verde</h4>
              <p className="meta-text">Aporte: {formatCurrency(150)} · 20 Árboles geolocalizados asignados</p>
            </div>
            <div className="row-actions">
              <Button size="sm" variant="outline">Ver Seguimiento</Button>
            </div>
          </div>
        </Card>
      </div>

      {/* KYC Wizard Modal */}
      <KycSubmissionWizard
        isOpen={isKycWizardOpen}
        onClose={() => setIsKycWizardOpen(false)}
      />
    </div>
  );
};
