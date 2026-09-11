import type { FC } from 'react';
import { useState } from 'react';
import { Navbar, Footer } from '../../shared/index.ts';
import {
  HomePage,
  ExploreProjectsPage,
  ProjectDetailPage,
  HowItWorksPage,
  ForCreatorsPage,
  LoginPage,
  RegisterPage,
  RecoverPasswordPage,
  CampaignsPage,
  CreatorDashboardPage,
  CampaignCreationWizardPage,
  SponsorDashboardPage,
  AdminKycVerificationPage,
} from '../../features/index.ts';

const CREATOR_LAYOUT_ROUTES = new Set(['creator', 'creator-campaign-create']);

export const AppRouter: FC = () => {
  const [currentRoute, setCurrentRoute] = useState<string>('administration');
  const [selectedProjectId, setSelectedProjectId] = useState<string>('1');

  const handleSelectProject = (projectId: string) => {
    setSelectedProjectId(projectId);
    setCurrentRoute('project-detail');
  };

  const handleCreatorNavigate = (itemId: string) => {
    if (itemId === 'panel') {
      setCurrentRoute('creator');
    }
  };

  const usesCreatorLayout = CREATOR_LAYOUT_ROUTES.has(currentRoute);
  const isAdminRoute = currentRoute === 'administration';

  const renderCurrentView = () => {
    switch (currentRoute) {
      case 'home':
        return <HomePage onNavigate={setCurrentRoute} />;
      case 'explore-projects':
        return <ExploreProjectsPage onSelectProject={handleSelectProject} />;
      case 'project-detail':
        return (
          <ProjectDetailPage
            projectId={selectedProjectId}
            onBack={() => setCurrentRoute('explore-projects')}
            onSponsor={() => setCurrentRoute('login')}
          />
        );
      case 'how-it-works':
        return <HowItWorksPage />;
      case 'for-creators':
        return <ForCreatorsPage onStartCampaign={() => setCurrentRoute('register')} />;
      case 'login':
        return (
          <LoginPage
            onNavigate={setCurrentRoute}
            onSuccess={() => setCurrentRoute('creator')}
          />
        );
      case 'register':
        return (
          <RegisterPage
            onNavigate={setCurrentRoute}
            onSuccess={() => setCurrentRoute('creator')}
          />
        );
      case 'recover-password':
        return <RecoverPasswordPage onNavigate={setCurrentRoute} />;
      case 'campaigns':
        return <CampaignsPage />;
      case 'creator':
        return (
          <CreatorDashboardPage
            onCreateProject={() => setCurrentRoute('creator-campaign-create')}
            onNavigate={handleCreatorNavigate}
          />
        );
      case 'creator-campaign-create':
        return (
          <CampaignCreationWizardPage
            onExit={() => setCurrentRoute('creator')}
            onNavigate={handleCreatorNavigate}
          />
        );
      case 'sponsor':
        return <SponsorDashboardPage />;
      case 'administration':
        return <AdminKycVerificationPage />;
      default:
        return <HomePage onNavigate={setCurrentRoute} />;
    }
  };

  const renderShell = () => {
    if (usesCreatorLayout) {
      return renderCurrentView();
    }

    if (isAdminRoute) {
      return (
        <main className="brotar-admin-fullscreen">{renderCurrentView()}</main>
      );
    }

    return (
      <>
        <Navbar currentRoute={currentRoute} onRouteChange={setCurrentRoute} />
        <main className="brotar-main-content">{renderCurrentView()}</main>
        <Footer />
      </>
    );
  };

  return (
    <div className="brotar-app-layout">
      <div className="feature-quick-switcher">
        <span className="switcher-label">Navegación de Features:</span>
        <div className="switcher-buttons">
          <button
            className={`switch-tag ${currentRoute === 'home' ? 'active' : ''}`}
            onClick={() => setCurrentRoute('home')}
          >
            Home
          </button>
          <button
            className={`switch-tag ${currentRoute === 'explore-projects' ? 'active' : ''}`}
            onClick={() => setCurrentRoute('explore-projects')}
          >
            Explorar
          </button>
          <button
            className={`switch-tag ${currentRoute === 'project-detail' ? 'active' : ''}`}
            onClick={() => setCurrentRoute('project-detail')}
          >
            Detalle
          </button>
          <button
            className={`switch-tag ${currentRoute === 'how-it-works' ? 'active' : ''}`}
            onClick={() => setCurrentRoute('how-it-works')}
          >
            Cómo Funciona
          </button>
          <button
            className={`switch-tag ${currentRoute === 'for-creators' ? 'active' : ''}`}
            onClick={() => setCurrentRoute('for-creators')}
          >
            Creadores
          </button>
          <button
            className={`switch-tag ${currentRoute === 'campaigns' ? 'active' : ''}`}
            onClick={() => setCurrentRoute('campaigns')}
          >
            Campañas
          </button>
          <button
            className={`switch-tag ${currentRoute === 'login' ? 'active' : ''}`}
            onClick={() => setCurrentRoute('login')}
          >
            Auth (Login)
          </button>
          <button
            className={`switch-tag ${currentRoute === 'creator' ? 'active' : ''}`}
            onClick={() => setCurrentRoute('creator')}
          >
            Dash: Creador
          </button>
          <button
            className={`switch-tag ${currentRoute === 'creator-campaign-create' ? 'active' : ''}`}
            onClick={() => setCurrentRoute('creator-campaign-create')}
          >
            Crear campaña
          </button>
          <button
            className={`switch-tag ${currentRoute === 'sponsor' ? 'active' : ''}`}
            onClick={() => setCurrentRoute('sponsor')}
          >
            Dash: Sponsor
          </button>
          <button
            className={`switch-tag ${currentRoute === 'administration' ? 'active' : ''}`}
            onClick={() => setCurrentRoute('administration')}
          >
            Admin
          </button>
        </div>
      </div>

      {renderShell()}
    </div>
  );
};
