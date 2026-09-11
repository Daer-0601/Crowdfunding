import type { FC } from 'react';

export interface AdminDashboardViewProps {
  onNavigateToTab: (tab: string) => void;
}

export const AdminDashboardView: FC<AdminDashboardViewProps> = ({ onNavigateToTab }) => {
  return (
    <div className="admin-dashboard-view">
      {/* Intro Header Card */}
      <div className="verification-card">
        <div className="card-header-intro">
          <h1 className="card-title">Panel de Administración</h1>
          <p className="card-subtitle">
            Supervisión global de la plataforma Brotar Bolivia, auditoría de usuarios y control de validaciones.
          </p>
        </div>

        {/* Dashboard Metric Cards Grid */}
        <div className="dashboard-stats-grid">
          <div className="stat-card">
            <div className="stat-icon-wrapper users">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </div>
            <div className="stat-content">
              <span className="stat-number">24</span>
              <span className="stat-label">Usuarios Registrados</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon-wrapper verified">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <polyline points="9 12 11 14 15 10" />
              </svg>
            </div>
            <div className="stat-content">
              <span className="stat-number">18</span>
              <span className="stat-label">Identidades Verificadas</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon-wrapper pending">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            </div>
            <div className="stat-content">
              <span className="stat-number">6</span>
              <span className="stat-label">Pendientes de Aprobación</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon-wrapper campaigns">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
                <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
              </svg>
            </div>
            <div className="stat-content">
              <span className="stat-number">8</span>
              <span className="stat-label">Campañas Activas</span>
            </div>
          </div>
        </div>

        {/* Action Shortcuts */}
        <div className="dashboard-shortcuts-section">
          <h3>Accesos Rápidos de Gestión</h3>
          <div className="shortcuts-grid">
            <div className="shortcut-card" onClick={() => onNavigateToTab('usuarios')}>
              <div className="shortcut-title-row">
                <span className="shortcut-icon">👥</span>
                <h4>Gestión de Usuarios</h4>
              </div>
              <p>Revisa el padrón completo de usuarios, donantes y entidades registradas en la plataforma.</p>
              <span className="shortcut-link-text">Ver todos los usuarios &rarr;</span>
            </div>

            <div className="shortcut-card" onClick={() => onNavigateToTab('verificacion')}>
              <div className="shortcut-title-row">
                <span className="shortcut-icon">🛡️</span>
                <h4>Cola de Verificación KYC</h4>
              </div>
              <p>Audita carnets de identidad (CI), NITs y autorizaciones antes de activar proyectos verdes.</p>
              <span className="shortcut-link-text">Ir a cola de verificación &rarr;</span>
            </div>
          </div>
        </div>

        <div className="table-card-accent-footer"></div>
      </div>
    </div>
  );
};
