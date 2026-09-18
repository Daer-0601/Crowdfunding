import type { FC } from 'react';
import { useCallback, useEffect, useState } from 'react';
import { Navbar, Footer } from '../../shared/index.ts';
import { AUTH_UNAUTHORIZED_EVENT } from '../../shared/api/apiClient.ts';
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
  CreatorProjectsPage,
  CreatorVerificationPage,
  CampaignCreationWizardPage,
  SponsorDashboardPage,
  AdminKycVerificationPage,
} from '../../features/index.ts';
import { useAuth } from '../../features/auth/context/useAuth.ts';
import type { UserRole } from '../../shared/types/index.ts';
import {
  canAccessRoute,
  homeRouteForRole,
  isProtectedRoute,
} from '../../features/auth/utils/roleHome.ts';

const CREATOR_LAYOUT_ROUTES = new Set([
  'creator',
  'creator-projects',
  'creator-verification',
  'creator-campaign-create',
]);

function resolveAccessibleRoute(
  route: string,
  userRole: UserRole | undefined,
  isBootstrapping: boolean,
): string {
  if (isBootstrapping) {
    return route;
  }
  if (isProtectedRoute(route) && !canAccessRoute(route, userRole)) {
    return userRole ? homeRouteForRole(userRole) : 'login';
  }
  return route;
}

export const AppRouter: FC = () => {
  const { user, isAuthenticated, isBootstrapping, logout, homeRoute } = useAuth();
  const [currentRoute, setCurrentRoute] = useState<string>('home');
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(null);
  const [editingCampaignId, setEditingCampaignId] = useState<string | null>(null);
  const [detailBackRoute, setDetailBackRoute] = useState<string>('explore-projects');
  const [adminInitialMenu, setAdminInitialMenu] = useState<string | undefined>(undefined);

  const navigate = useCallback(
    (route: string) => {
      if (route !== 'creator-campaign-create') {
        setEditingCampaignId(null);
      }
      if (route !== 'administration') {
        setAdminInitialMenu(undefined);
      }
      if (isProtectedRoute(route) && !canAccessRoute(route, user?.role)) {
        if (!user) {
          setCurrentRoute('login');
          return;
        }
        setCurrentRoute(homeRouteForRole(user.role));
        return;
      }
      setCurrentRoute(route);
    },
    [user],
  );

  useEffect(() => {
    const onUnauthorized = () => {
      setCurrentRoute('login');
    };
    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, onUnauthorized);
    return () => {
      window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, onUnauthorized);
    };
  }, []);

  const handleLogout = () => {
    logout();
    setCurrentRoute('home');
  };

  const openCampaignDetail = (campaignId: string, backRoute: string) => {
    setSelectedCampaignId(campaignId);
    setDetailBackRoute(backRoute);
    setCurrentRoute('project-detail');
  };

  const handleSelectCampaign = (campaignId: string) => {
    openCampaignDetail(campaignId, 'explore-projects');
  };

  const handleCreatorNavigate = (itemId: string) => {
    if (itemId === 'panel') {
      navigate('creator');
      return;
    }
    if (itemId === 'my-projects') {
      navigate('creator-projects');
      return;
    }
    if (itemId === 'verification') {
      navigate('creator-verification');
      return;
    }
    if (itemId === 'logout') {
      handleLogout();
    }
  };

  const openCreateCampaign = () => {
    setEditingCampaignId(null);
    navigate('creator-campaign-create');
  };

  const continueCampaign = (campaignId: string) => {
    setEditingCampaignId(campaignId);
    setCurrentRoute('creator-campaign-create');
  };

  const activeRoute = resolveAccessibleRoute(currentRoute, user?.role, isBootstrapping);
  const usesCreatorLayout = CREATOR_LAYOUT_ROUTES.has(activeRoute);
  const isAdminRoute = activeRoute === 'administration';

  if (isBootstrapping) {
    return (
      <div className="brotar-app-layout auth-bootstrapping">
        <p>Cargando sesión…</p>
      </div>
    );
  }

  const renderCurrentView = () => {
    switch (activeRoute) {
      case 'home':
        return (
          <HomePage
            onNavigate={navigate}
            onSelectProject={(campaignId) => openCampaignDetail(campaignId, 'home')}
          />
        );
      case 'explore-projects':
        return <ExploreProjectsPage onSelectProject={handleSelectCampaign} />;
      case 'project-detail':
        return (
          <ProjectDetailPage
            campaignId={selectedCampaignId}
            onBack={() => navigate(detailBackRoute)}
            onSponsor={() => navigate(isAuthenticated ? 'sponsor' : 'login')}
          />
        );
      case 'how-it-works':
        return <HowItWorksPage />;
      case 'for-creators':
        return (
          <ForCreatorsPage
            onStartCampaign={() =>
              navigate(
                isAuthenticated && user?.role === 'creator'
                  ? 'creator-campaign-create'
                  : 'register',
              )
            }
          />
        );
      case 'login':
        return (
          <LoginPage onNavigate={navigate} onSuccess={(route) => navigate(route)} />
        );
      case 'register':
        return (
          <RegisterPage onNavigate={navigate} onSuccess={(route) => navigate(route)} />
        );
      case 'recover-password':
        return <RecoverPasswordPage onNavigate={navigate} />;
      case 'campaigns':
        return (
          <CampaignsPage
            onSelectCampaign={(campaignId) => openCampaignDetail(campaignId, 'campaigns')}
          />
        );
      case 'creator':
        return (
          <CreatorDashboardPage
            onCreateProject={openCreateCampaign}
            onContinueCampaign={continueCampaign}
            onViewCampaign={(campaignId) => openCampaignDetail(campaignId, 'creator')}
            onGoToProjects={() => navigate('creator-projects')}
            onGoToVerification={() => navigate('creator-verification')}
            onNavigate={handleCreatorNavigate}
            onLogout={handleLogout}
          />
        );
      case 'creator-projects':
        return (
          <CreatorProjectsPage
            onCreateProject={openCreateCampaign}
            onContinueCampaign={continueCampaign}
            onViewCampaign={(campaignId) =>
              openCampaignDetail(campaignId, 'creator-projects')
            }
            onNavigate={handleCreatorNavigate}
            onLogout={handleLogout}
          />
        );
      case 'creator-verification':
        return (
          <CreatorVerificationPage
            onNavigate={handleCreatorNavigate}
            onLogout={handleLogout}
          />
        );
      case 'creator-campaign-create':
        return (
          <CampaignCreationWizardPage
            key={editingCampaignId ?? 'new-campaign'}
            campaignId={editingCampaignId}
            onExit={() => {
              setEditingCampaignId(null);
              navigate('creator-projects');
            }}
            onNavigate={handleCreatorNavigate}
            onLogout={handleLogout}
          />
        );
      case 'sponsor':
        return <SponsorDashboardPage onLogout={handleLogout} />;
      case 'administration':
        return (
          <AdminKycVerificationPage
            key={adminInitialMenu ?? 'admin-default'}
            onLogout={handleLogout}
            initialMenu={adminInitialMenu}
          />
        );
      default:
        return (
          <HomePage
            onNavigate={navigate}
            onSelectProject={(campaignId) => openCampaignDetail(campaignId, 'home')}
          />
        );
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
        <Navbar
          currentRoute={activeRoute}
          onRouteChange={navigate}
          isAuthenticated={isAuthenticated}
          userName={user?.fullName}
          userRoleLabel={
            user?.role === 'creator'
              ? 'Creador'
              : user?.role === 'sponsor'
                ? 'Patrocinador'
                : user?.role === 'admin'
                  ? 'Administración'
                  : undefined
          }
          onLogout={handleLogout}
        />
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
            className={`switch-tag ${activeRoute === 'home' ? 'active' : ''}`}
            onClick={() => navigate('home')}
          >
            Home
          </button>
          <button
            className={`switch-tag ${activeRoute === 'explore-projects' ? 'active' : ''}`}
            onClick={() => navigate('explore-projects')}
          >
            Explorar
          </button>
          <button
            className={`switch-tag ${activeRoute === 'campaigns' ? 'active' : ''}`}
            onClick={() => navigate('campaigns')}
          >
            Campañas
          </button>
          <button
            className={`switch-tag ${activeRoute === 'login' ? 'active' : ''}`}
            onClick={() => navigate('login')}
          >
            Auth (Login)
          </button>
          <button
            className={`switch-tag ${activeRoute === 'creator' ? 'active' : ''}`}
            onClick={() => navigate('creator')}
          >
            Creator Panel
          </button>
          <button
            className={`switch-tag ${activeRoute === 'creator-projects' ? 'active' : ''}`}
            onClick={() => navigate('creator-projects')}
          >
            Mis proyectos
          </button>
          <button
            className={`switch-tag ${activeRoute === 'creator-verification' ? 'active' : ''}`}
            onClick={() => navigate('creator-verification')}
          >
            Verificación
          </button>
          <button
            className={`switch-tag ${activeRoute === 'creator-campaign-create' ? 'active' : ''}`}
            onClick={() => navigate('creator-campaign-create')}
          >
            Crear campaña
          </button>
          <button
            className={`switch-tag ${activeRoute === 'administration' ? 'active' : ''}`}
            onClick={() => {
              setAdminInitialMenu(undefined);
              navigate('administration');
            }}
          >
            Admin
          </button>
          <button
            className="switch-tag"
            onClick={() => {
              setAdminInitialMenu('revision');
              navigate('administration');
            }}
          >
            Admin Review
          </button>
          {isAuthenticated ? (
            <button className="switch-tag" onClick={handleLogout}>
              Logout ({homeRoute})
            </button>
          ) : null}
        </div>
      </div>

      {renderShell()}
    </div>
  );
};
