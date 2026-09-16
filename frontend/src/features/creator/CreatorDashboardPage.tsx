import type { FC } from 'react';
import { useState } from 'react';
import { Card, Button, DashboardLayout, formatCurrency } from '../../shared/index.ts';
import { useAuth } from '../auth/context/AuthContext.tsx';
import { KycStatusBanner } from '../kyc/components/KycStatusBanner.tsx';
import { KycSubmissionWizard } from '../kyc/components/KycSubmissionWizard.tsx';

export interface CreatorDashboardPageProps {
  onCreateProject?: () => void;
  onNavigate?: (itemId: string) => void;
  onLogout?: () => void;
}

export const CreatorDashboardPage: FC<CreatorDashboardPageProps> = ({
  onCreateProject,
  onNavigate,
  onLogout,
}) => {
  const { user } = useAuth();
  const [isKycWizardOpen, setIsKycWizardOpen] = useState<boolean>(false);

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
            <h1 className="page-title">Panel de Creador</h1>
            <p className="page-subtitle">
              Gestiona tus proyectos verdes, métricas de recaudación y actualizaciones.
            </p>
          </div>
          <Button size="md" variant="primary" onClick={onCreateProject}>
            + Crear Nuevo Proyecto
          </Button>
        </div>

        {/* KYC Status & Submission Banner */}
        <KycStatusBanner onStartKyc={() => setIsKycWizardOpen(true)} />

        <div className="dashboard-metrics">
          <Card padding="md" variant="flat">
            <span className="metric-label">Total Recaudado</span>
            <span className="metric-value">{formatCurrency(18500)}</span>
          </Card>
          <Card padding="md" variant="flat">
            <span className="metric-label">Patrocinadores Activos</span>
            <span className="metric-value">142</span>
          </Card>
          <Card padding="md" variant="flat">
            <span className="metric-label">Hitos Completados</span>
            <span className="metric-value">3 / 5</span>
          </Card>
        </div>

        <div className="dashboard-section">
          <h3>Tus Proyectos Activos</h3>
          <Card padding="lg">
            <div className="project-row">
              <div>
                <h4>Reforestación Bosque Nativo Sierra Verde</h4>
                <p className="meta-text">
                  Meta: {formatCurrency(25000)} · Estado: En Financiación (74%)
                </p>
              </div>
              <div className="row-actions">
                <Button size="sm" variant="outline">
                  Publicar Actualización
                </Button>
                <Button size="sm" variant="secondary">
                  Editar
                </Button>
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
    </DashboardLayout>
  );
};
