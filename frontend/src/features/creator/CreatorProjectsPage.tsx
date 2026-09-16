import type { FC } from 'react';
import { Button, DashboardLayout } from '../../shared/index.ts';
import { useAuth } from '../auth/context/useAuth.ts';
import { useCreatorCampaigns } from './hooks/useCreatorCampaigns.ts';
import { CreatorCampaignList } from './components/CreatorCampaignList.tsx';
import './CreatorDashboardPage.css';

export interface CreatorProjectsPageProps {
  onCreateProject?: () => void;
  onContinueCampaign?: (campaignId: string) => void;
  onViewCampaign?: (campaignId: string) => void;
  onNavigate?: (itemId: string) => void;
  onLogout?: () => void;
}

export const CreatorProjectsPage: FC<CreatorProjectsPageProps> = ({
  onCreateProject,
  onContinueCampaign,
  onViewCampaign,
  onNavigate,
  onLogout,
}) => {
  const { user } = useAuth();
  const { campaigns, isLoading, error } = useCreatorCampaigns();

  return (
    <DashboardLayout
      variant="creator"
      activeItem="my-projects"
      userName={user?.fullName ?? 'Creador'}
      onNavigate={onNavigate}
      onLogout={onLogout}
    >
      <div className="creator-dash">
        <header className="creator-dash__header">
          <div>
            <p className="creator-dash__eyebrow">Gestión</p>
            <h1 className="creator-dash__title">Mis proyectos</h1>
            <p className="creator-dash__subtitle">
              Continúa borradores, revisa estados y abre campañas publicadas.
            </p>
          </div>
          <Button size="md" variant="primary" onClick={onCreateProject}>
            Crear campaña
          </Button>
        </header>

        <section className="creator-dash__section">
          <CreatorCampaignList
            campaigns={campaigns}
            isLoading={isLoading}
            error={error}
            onContinueCampaign={onContinueCampaign}
            onViewPublished={onViewCampaign}
          />
        </section>
      </div>
    </DashboardLayout>
  );
};
