import type { FC } from 'react';
import { useState } from 'react';
import './AdminKycVerificationPage.css';
import { useKycVerification } from './hooks/useKycVerification.ts';
import { KycStatusBadge } from './components/KycStatusBadge.tsx';
import { KycDetailModal } from './components/KycDetailModal.tsx';
import { AdminUsersView } from './components/AdminUsersView.tsx';
import { AdminDashboardView } from './components/AdminDashboardView.tsx';
import type { KycRowItem } from './types/admin.types.ts';
import { useAuth } from '../auth/context/AuthContext.tsx';

export interface AdminKycVerificationPageProps {
  onLogout?: () => void;
}

export const AdminKycVerificationPage: FC<AdminKycVerificationPageProps> = ({ onLogout }) => {
  const { user } = useAuth();
  const {
    activeQueue,
    setActiveQueue,
    searchQuery,
    setSearchQuery,
    currentPage,
    setCurrentPage,
    paginationMeta,
    items,
    counts,
    isLoading,
    selectedItem,
    isModalOpen,
    setIsModalOpen,
    handleOpenDetail,
    handleUpdateStatus,
  } = useKycVerification();

  const [activeMenu, setActiveMenu] = useState<string>('usuarios');
  const [showFilterDropdown, setShowFilterDropdown] = useState<boolean>(false);
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('all');
  const [verificationSortField, setVerificationSortField] = useState<'name' | 'ciDocument' | 'submissionDate' | 'status'>('submissionDate');
  const [verificationSortDir, setVerificationSortDir] = useState<'asc' | 'desc'>('desc');

  const handleVerificationSort = (field: 'name' | 'ciDocument' | 'submissionDate' | 'status') => {
    if (verificationSortField === field) {
      setVerificationSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setVerificationSortField(field);
      setVerificationSortDir('asc');
    }
  };

  const filteredItems = [...items]
    .filter((item) => {
      if (selectedStatusFilter === 'all') return true;
      return item.status === selectedStatusFilter;
    })
    .sort((a, b) => {
      let cmp: number;
      switch (verificationSortField) {
        case 'name':
          cmp = a.name.localeCompare(b.name);
          break;
        case 'ciDocument':
          cmp = a.ciDocument.localeCompare(b.ciDocument);
          break;
        case 'status':
          cmp = a.status.localeCompare(b.status);
          break;
        case 'submissionDate':
        default:
          cmp = new Date(a.rawUser.createdAt).getTime() - new Date(b.rawUser.createdAt).getTime();
          break;
      }
      return verificationSortDir === 'asc' ? cmp : -cmp;
    });

  const renderKycSortIndicator = (field: 'name' | 'ciDocument' | 'submissionDate' | 'status') => {
    if (verificationSortField !== field) {
      return <span className="sort-icon-idle">↕</span>;
    }
    return <span className="sort-icon-active">{verificationSortDir === 'asc' ? '▲' : '▼'}</span>;
  };

  return (
    <div className="brotar-admin-workspace">
      {/* 1. Left Navigation Sidebar */}
      <aside className="admin-sidebar">
        <div className="sidebar-brand">
          <div className="brand-logo-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
          </div>
          <span className="brand-title">
            Brotar <span className="brand-admin-tag">ADMIN</span>
          </span>
        </div>

        <nav className="sidebar-nav">
          <button
            type="button"
            className={`nav-item ${activeMenu === 'panel' ? 'active' : ''}`}
            onClick={() => setActiveMenu('panel')}
          >
            <svg className="nav-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="14" width="7" height="7" rx="1" />
              <rect x="3" y="14" width="7" height="7" rx="1" />
            </svg>
            <span>Panel de Administracion</span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeMenu === 'usuarios' ? 'active' : ''}`}
            onClick={() => setActiveMenu('usuarios')}
          >
            <svg className="nav-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
            <span>Usuarios</span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeMenu === 'verificacion' ? 'active' : ''}`}
            onClick={() => setActiveMenu('verificacion')}
          >
            <svg className="nav-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <polyline points="9 12 11 14 15 10" />
            </svg>
            <span>Verificación</span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeMenu === 'revision' ? 'active' : ''}`}
            onClick={() => setActiveMenu('revision')}
          >
            <svg className="nav-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="9 11 12 14 22 4" />
              <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
            </svg>
            <span>Panel de Revisión</span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeMenu === 'finanzas' ? 'active' : ''}`}
            onClick={() => setActiveMenu('finanzas')}
          >
            <svg className="nav-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="2" y="6" width="20" height="12" rx="2" />
              <circle cx="12" cy="12" r="2" />
              <path d="M6 12h.01M18 12h.01" />
            </svg>
            <span>Finanzas</span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeMenu === 'conciliacion' ? 'active' : ''}`}
            onClick={() => setActiveMenu('conciliacion')}
          >
            <svg className="nav-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="4" width="18" height="18" rx="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
            <span>Conciliación</span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeMenu === 'desembolsos' ? 'active' : ''}`}
            onClick={() => setActiveMenu('desembolsos')}
          >
            <svg className="nav-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
              <line x1="1" y1="10" x2="23" y2="10" />
            </svg>
            <span>Desembolsos</span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeMenu === 'disputas' ? 'active' : ''}`}
            onClick={() => setActiveMenu('disputas')}
          >
            <svg className="nav-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
            </svg>
            <span>Disputas</span>
          </button>
        </nav>

        <div className="sidebar-admin-profile">
          <div className="profile-avatar-circle">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
          </div>
          <div className="profile-details">
            <span className="profile-name">{user?.fullName ?? 'Admin Brotar'}</span>
            <span className="profile-role">{user?.email ?? 'Administración'}</span>
          </div>
          {onLogout ? (
            <button type="button" className="admin-logout-btn" onClick={onLogout}>
              Cerrar sesión
            </button>
          ) : null}
        </div>
      </aside>

      {/* 2. Main Administration Area */}
      <div className="admin-main-container">
        {/* Top Navbar */}
        <header className="admin-top-header">
          <div className="top-brand">
            <svg className="leaf-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
              <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
            </svg>
            <span className="brand-logo-text">brotar</span>
          </div>

          <div className="top-actions">
            <button type="button" className="notification-btn" title="Notificaciones">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
            </button>

            <div className="admin-user-info">
              <span className="admin-user-name">Ana Delgado</span>
              <span className="admin-user-title">Administración</span>
            </div>
          </div>
        </header>

        {/* Content Body based on activeMenu */}
        <main className="admin-content-body">
          {activeMenu === 'panel' && <AdminDashboardView onNavigateToTab={setActiveMenu} />}

          {activeMenu === 'usuarios' && (
            <AdminUsersView onNavigateToKyc={() => setActiveMenu('verificacion')} />
          )}

          {activeMenu === 'verificacion' && (
            <>
              {/* Section Header Card */}
              <div className="verification-card">
                <div className="card-header-intro">
                  <h1 className="card-title">Verificación de Identidad</h1>
                  <p className="card-subtitle">
                    Revisa documentos y confirma la identidad antes de habilitar campañas
                  </p>
                </div>

                {/* Top Unified Controls Bar: Search + Filter + Queue Pills */}
                <div className="unified-top-toolbar">
                  {/* Search Input & Status Filter */}
                  <div className="search-filter-row">
                    <div className="search-input-wrapper">
                      <svg className="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="11" cy="11" r="8" />
                        <line x1="21" y1="21" x2="16.65" y2="16.65" />
                      </svg>
                      <input
                        type="text"
                        placeholder="Buscar..."
                        value={searchQuery}
                        onChange={(e) => {
                          setSearchQuery(e.target.value);
                          setCurrentPage(1);
                        }}
                        className="admin-search-input"
                      />
                    </div>

                    <div className="filter-dropdown-wrapper">
                      <button
                        type="button"
                        className={`filter-btn ${showFilterDropdown ? 'active' : ''}`}
                        onClick={() => setShowFilterDropdown(!showFilterDropdown)}
                        title="Filtrar por estado"
                      >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
                        </svg>
                      </button>

                      {showFilterDropdown && (
                        <div className="filter-menu">
                          <button
                            type="button"
                            className={`filter-option ${selectedStatusFilter === 'all' ? 'active' : ''}`}
                            onClick={() => {
                              setSelectedStatusFilter('all');
                              setShowFilterDropdown(false);
                            }}
                          >
                            Todos los estados
                          </button>
                          <button
                            type="button"
                            className={`filter-option ${selectedStatusFilter === 'pending' ? 'active' : ''}`}
                            onClick={() => {
                              setSelectedStatusFilter('pending');
                              setShowFilterDropdown(false);
                            }}
                          >
                            Pendientes
                          </button>
                          <button
                            type="button"
                            className={`filter-option ${selectedStatusFilter === 'requires_documentation' ? 'active' : ''}`}
                            onClick={() => {
                              setSelectedStatusFilter('requires_documentation');
                              setShowFilterDropdown(false);
                            }}
                          >
                            Requiere Documentación
                          </button>
                          <button
                            type="button"
                            className={`filter-option ${selectedStatusFilter === 'verified' ? 'active' : ''}`}
                            onClick={() => {
                              setSelectedStatusFilter('verified');
                              setShowFilterDropdown(false);
                            }}
                          >
                            Verificados
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Queue Pills */}
                  <div className="queue-pill-group role-pills-row">
                    <button
                      type="button"
                      className={`queue-pill ${activeQueue === 'sponsor' ? 'active' : ''}`}
                      onClick={() => {
                        setActiveQueue('sponsor');
                        setCurrentPage(1);
                      }}
                    >
                      Cola KYC (Personas naturales) ({counts.kycCount})
                    </button>
                    <button
                      type="button"
                      className={`queue-pill ${activeQueue === 'creator' ? 'active' : ''}`}
                      onClick={() => {
                        setActiveQueue('creator');
                        setCurrentPage(1);
                      }}
                    >
                      Cola KYB (Organizaciones/ONGs) ({counts.kybCount})
                    </button>
                  </div>
                </div>

                {/* Verification Table */}
                <div className="verification-table-container">
                  <table className="verification-table">
                    <thead>
                      <tr>
                        <th
                          style={{ width: '32%', cursor: 'pointer' }}
                          onClick={() => handleVerificationSort('name')}
                          className="th-sortable"
                          title="Ordenar por Nombre / Organización"
                        >
                          <div className="th-content">
                            <span>Nombre / Organizacion</span>
                            {renderKycSortIndicator('name')}
                          </div>
                        </th>
                        <th
                          style={{ width: '22%', cursor: 'pointer' }}
                          onClick={() => handleVerificationSort('ciDocument')}
                          className="th-sortable"
                          title="Ordenar por CI / Documento"
                        >
                          <div className="th-content">
                            <span>Nro de CI</span>
                            {renderKycSortIndicator('ciDocument')}
                          </div>
                        </th>
                        <th
                          style={{ width: '24%', cursor: 'pointer' }}
                          onClick={() => handleVerificationSort('submissionDate')}
                          className="th-sortable"
                          title="Ordenar por Fecha de envío"
                        >
                          <div className="th-content">
                            <span>Fecha de envio</span>
                            {renderKycSortIndicator('submissionDate')}
                          </div>
                        </th>
                        <th
                          style={{ width: '22%', cursor: 'pointer' }}
                          onClick={() => handleVerificationSort('status')}
                          className="th-sortable"
                          title="Ordenar por Estado"
                        >
                          <div className="th-content">
                            <span>Estado</span>
                            {renderKycSortIndicator('status')}
                          </div>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {isLoading ? (
                        <tr>
                          <td colSpan={4} className="empty-state">
                            <div className="loading-spinner-row">
                              <span className="spinner-dot"></span> Cargando solicitudes de verificación...
                            </div>
                          </td>
                        </tr>
                      ) : filteredItems.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="empty-state">
                            No se encontraron registros en esta cola.
                          </td>
                        </tr>
                      ) : (
                        filteredItems.map((item: KycRowItem) => (
                          <tr
                            key={item.id}
                            className="verification-row"
                            onClick={() => handleOpenDetail(item)}
                            title="Haz clic para auditar la documentación y cambiar estado"
                          >
                            <td className="td-name">
                              <strong>{item.name}</strong>
                            </td>
                            <td className="td-ci">{item.ciDocument}</td>
                            <td className="td-date">{item.submissionDate}</td>
                            <td className="td-status">
                              <KycStatusBadge status={item.status} />
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>

                  <div className="table-card-accent-footer"></div>
                </div>
              </div>

              {/* Sole Bottom Pagination Bar */}
              <div className="pagination-bottom-container">
                <div className="pagination-wrapper">
                  <button
                    type="button"
                    className="page-btn nav-arrow"
                    disabled={currentPage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  >
                    &lt;
                  </button>
                  <button
                    type="button"
                    className={`page-btn ${currentPage === 1 ? 'active' : ''}`}
                    onClick={() => setCurrentPage(1)}
                  >
                    1
                  </button>
                  {paginationMeta.totalPages > 1 && (
                    <button
                      type="button"
                      className={`page-btn ${currentPage === 2 ? 'active' : ''}`}
                      onClick={() => setCurrentPage(2)}
                    >
                      2
                    </button>
                  )}
                  {paginationMeta.totalPages > 2 && <span className="page-dots">...</span>}
                  <button
                    type="button"
                    className="page-btn nav-arrow"
                    disabled={currentPage >= paginationMeta.totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(paginationMeta.totalPages, p + 1))}
                  >
                    &gt;
                  </button>
                </div>
              </div>
            </>
          )}

          {activeMenu !== 'panel' && activeMenu !== 'usuarios' && activeMenu !== 'verificacion' && (
            <div className="verification-card" style={{ padding: '48px', textAlign: 'center' }}>
              <h2>Módulo en Preparación</h2>
              <p style={{ color: '#64748b', marginTop: '8px' }}>
                La sección <strong>{activeMenu}</strong> estará disponible próximamente en las siguientes fases.
              </p>
            </div>
          )}
        </main>

        {/* 3. Footer */}
        <footer className="admin-bottom-footer">
          <span className="copyright-text">
            © 2026 Brotar Bolivia. Todos los derechos reservados.
          </span>
          <div className="footer-links">
            <a href="#seguridad" className="footer-link">
              Seguridad de Datos
            </a>
            <a href="#auditoria" className="footer-link">
              Log de Auditoría
            </a>
          </div>
        </footer>
      </div>

      {/* KYC / KYB Document Review Modal */}
      <KycDetailModal
        isOpen={isModalOpen}
        item={selectedItem}
        onClose={() => setIsModalOpen(false)}
        onUpdateStatus={handleUpdateStatus}
      />
    </div>
  );
};
