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
  SponsorDashboardPage,
  AdminKycVerificationPage,
} from '../../features/index.ts';

export const AppRouter: FC = () => {
  const [currentRoute, setCurrentRoute] = useState<string>('administration');
  const [selectedProjectId, setSelectedProjectId] = useState<string>('1');

  const handleSelectProject = (projectId: string) => {
    setSelectedProjectId(projectId);
    setCurrentRoute('project-detail');
  };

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
        return <CreatorDashboardPage />;
      case 'sponsor':
        return <SponsorDashboardPage />;
      case 'administration':
        return <AdminKycVerificationPage />;
      default:
        return <HomePage onNavigate={setCurrentRoute} />;
    }
  };

  const isAdminRoute = currentRoute === 'administration';

  return (
    <div className="brotar-app-layout">
      {/* Quick switcher bar for easy preview of all feature modules */}
      <div className="feature-quick-switcher">
        <span className="switcher-label">🌿 Navegación de Features:</span>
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
            className={`switch-tag ${currentRoute === 'sponsor' ? 'active' : ''}`}
            onClick={() => setCurrentRoute('sponsor')}
          >
            Dash: Sponsor
          </button>
          <button
            className={`switch-tag ${currentRoute === 'administration' ? 'active' : ''}`}
            onClick={() => setCurrentRoute('administration')}
          >
            Admin (KYC)
          </button>
        </div>
      </div>

      {!isAdminRoute && <Navbar currentRoute={currentRoute} onRouteChange={setCurrentRoute} />}
      <main className={isAdminRoute ? 'brotar-admin-fullscreen' : 'brotar-main-content'}>
        {renderCurrentView()}
      </main>
      {!isAdminRoute && <Footer />}
    </div>
  );
};
