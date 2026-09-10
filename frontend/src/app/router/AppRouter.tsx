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
      {!isAdminRoute && <Navbar currentRoute={currentRoute} onRouteChange={setCurrentRoute} />}
      <main className={isAdminRoute ? 'brotar-admin-fullscreen' : 'brotar-main-content'}>
        {renderCurrentView()}
      </main>
      {!isAdminRoute && <Footer />}
    </div>
  );
};
