import type { FC } from 'react';
import { useState } from 'react';
import {
  LayoutDashboard,
  Users,
  ShieldCheck,
  ClipboardCheck,
  Landmark,
  Scale,
  Receipt,
  AlertTriangle,
  Search,
  Filter,
  Bell,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Shield,
  Sprout,
  User as UserIcon,
  Menu,
} from 'lucide-react';
import './AdminKycVerificationPage.css';
import { useKycVerification } from './hooks/useKycVerification.ts';
import { KycStatusBadge } from './components/KycStatusBadge.tsx';
import { KycDetailModal } from './components/KycDetailModal.tsx';
import { AdminUsersView } from './components/AdminUsersView.tsx';
import { AdminDashboardView } from './components/AdminDashboardView.tsx';
import { AdminCampaignReviewView } from './components/AdminCampaignReviewView.tsx';
import { AdminFinanceView } from './components/finance/AdminFinanceView.tsx';
import { AdminReconciliationView } from './components/finance/AdminReconciliationView.tsx';
import { AdminDisbursementsView } from './components/finance/AdminDisbursementsView.tsx';
import { AdminDisputesView } from './components/finance/AdminDisputesView.tsx';
import { DynamicPagination } from './components/DynamicPagination.tsx';
import type { KycRowItem } from './types/admin.types.ts';
import { useAuth } from '../auth/context/useAuth.ts';

/** Secciones del panel que ya tienen vista propia; el resto muestra el aviso de "en preparacion". */
const IMPLEMENTED_ADMIN_MENUS = new Set([
  'panel',
  'usuarios',
  'verificacion',
  'revision',
  'finanzas',
  'conciliacion',
  'desembolsos',
  'disputas',
]);

export interface AdminKycVerificationPageProps {
  onLogout?: () => void;
  initialMenu?: string;
}

export const AdminKycVerificationPage: FC<AdminKycVerificationPageProps> = ({
  onLogout,
  initialMenu,
}) => {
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
    loadError,
    selectedItem,
    isModalOpen,
    setIsModalOpen,
    handleOpenDetail,
    handleUpdateStatus,
    isLoadingDetail,
    detailError,
    retryDetail,
    updateError,
    refresh,
  } = useKycVerification();

  const [activeMenu, setActiveMenu] = useState<string>(initialMenu ?? 'usuarios');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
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
          cmp = (a.ciDocument ?? '').localeCompare(b.ciDocument ?? '');
          break;
        case 'status':
          cmp = a.status.localeCompare(b.status);
          break;
        case 'submissionDate':
        default:
          cmp =
            (a.submittedAtIso ? new Date(a.submittedAtIso).getTime() : 0) -
            (b.submittedAtIso ? new Date(b.submittedAtIso).getTime() : 0);
          break;
      }
      return verificationSortDir === 'asc' ? cmp : -cmp;
    });

  const renderKycSortIndicator = (field: 'name' | 'ciDocument' | 'submissionDate' | 'status') => {
    if (verificationSortField !== field) {
      return <ArrowUpDown size={14} className="sort-icon-idle" />;
    }
    return verificationSortDir === 'asc' ? (
      <ArrowUp size={14} className="sort-icon-active" />
    ) : (
      <ArrowDown size={14} className="sort-icon-active" />
    );
  };

  return (
    <div className="brotar-admin-workspace">
      {/* Mobile Drawer Backdrop */}
      {isMobileMenuOpen && (
        <div
          className="admin-sidebar-mobile-backdrop"
          onClick={() => setIsMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* 1. Left Navigation Sidebar */}
      <aside className={`admin-sidebar ${isMobileMenuOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-logo-icon">
            <Shield size={18} />
          </div>
          <span className="brand-title">
            Brotar <span className="brand-admin-tag">ADMIN</span>
          </span>
        </div>

        <nav className="sidebar-nav">
          <button
            type="button"
            className={`nav-item ${activeMenu === 'panel' ? 'active' : ''}`}
            onClick={() => {
              setActiveMenu('panel');
              setIsMobileMenuOpen(false);
            }}
          >
            <LayoutDashboard size={18} className="nav-icon" />
            <span>Panel de Administracion</span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeMenu === 'usuarios' ? 'active' : ''}`}
            onClick={() => {
              setActiveMenu('usuarios');
              setIsMobileMenuOpen(false);
            }}
          >
            <Users size={18} className="nav-icon" />
            <span>Usuarios</span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeMenu === 'verificacion' ? 'active' : ''}`}
            onClick={() => {
              setActiveMenu('verificacion');
              setIsMobileMenuOpen(false);
            }}
          >
            <ShieldCheck size={18} className="nav-icon" />
            <span>Verificación</span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeMenu === 'revision' ? 'active' : ''}`}
            onClick={() => {
              setActiveMenu('revision');
              setIsMobileMenuOpen(false);
            }}
          >
            <ClipboardCheck size={18} className="nav-icon" />
            <span>Panel de Revisión</span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeMenu === 'finanzas' ? 'active' : ''}`}
            onClick={() => {
              setActiveMenu('finanzas');
              setIsMobileMenuOpen(false);
            }}
          >
            <Landmark size={18} className="nav-icon" />
            <span>Finanzas</span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeMenu === 'conciliacion' ? 'active' : ''}`}
            onClick={() => {
              setActiveMenu('conciliacion');
              setIsMobileMenuOpen(false);
            }}
          >
            <Scale size={18} className="nav-icon" />
            <span>Conciliación</span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeMenu === 'desembolsos' ? 'active' : ''}`}
            onClick={() => {
              setActiveMenu('desembolsos');
              setIsMobileMenuOpen(false);
            }}
          >
            <Receipt size={18} className="nav-icon" />
            <span>Desembolsos</span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeMenu === 'disputas' ? 'active' : ''}`}
            onClick={() => {
              setActiveMenu('disputas');
              setIsMobileMenuOpen(false);
            }}
          >
            <AlertTriangle size={18} className="nav-icon" />
            <span>Disputas</span>
          </button>
        </nav>

        <div className="sidebar-admin-profile">
          <div className="profile-avatar-circle">
            <UserIcon size={18} />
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
          <div className="top-brand-cluster">
            <button
              type="button"
              className="mobile-menu-toggle-btn"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label="Abrir menú de navegación"
            >
              <Menu size={22} />
            </button>

            <div className="top-brand">
              <Sprout size={22} className="leaf-icon" />
              <span className="brand-logo-text">brotar</span>
            </div>
          </div>

          <div className="top-actions">
            <button type="button" className="notification-btn" title="Notificaciones">
              <Bell size={18} />
            </button>
          </div>
        </header>

        {/* Content Body based on activeMenu */}
        <main className="admin-content-body">
          {activeMenu === 'panel' && <AdminDashboardView onNavigateToTab={setActiveMenu} />}

          {activeMenu === 'usuarios' && (
            <AdminUsersView onNavigateToKyc={() => setActiveMenu('verificacion')} />
          )}

          {activeMenu === 'revision' && <AdminCampaignReviewView />}

          {/* Modulo de finanzas */}
          {activeMenu === 'finanzas' && <AdminFinanceView />}

          {activeMenu === 'conciliacion' && <AdminReconciliationView />}

          {activeMenu === 'desembolsos' && <AdminDisbursementsView />}

          {activeMenu === 'disputas' && <AdminDisputesView />}

          {activeMenu === 'verificacion' && (
            <>
              {/* 1. Header & Intro (OUTSIDE table card) */}
              <div className="admin-section-header">
                <div className="section-title-wrap">
                  <h1 className="admin-page-title">Verificación de Identidad</h1>
                  <p className="admin-page-subtitle">
                    Revisa documentos y confirma la identidad antes de habilitar campañas
                  </p>
                </div>
              </div>

              {/* 2. Unified Toolbar: Search + Status Filter + Queue Pills (OUTSIDE table card) */}
              <div className="admin-outside-toolbar">
                {/* Search Input & Status Filter */}
                <div className="search-filter-cluster">
                  <div className="search-input-wrapper">
                    <Search size={18} className="search-icon" />
                    <input
                      type="text"
                      placeholder="Buscar por nombre, CI o entidad..."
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
                      <Filter size={18} />
                      {selectedStatusFilter !== 'all' && <span className="filter-active-indicator" />}
                    </button>

                    {showFilterDropdown && (
                      <div className="filter-menu dropdown-portal-fixed">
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
                    Cola KYC (Personas naturales)
                    {counts.kycCount !== null ? ` (${counts.kycCount})` : ''}
                  </button>
                  <button
                    type="button"
                    className={`queue-pill ${activeQueue === 'creator' ? 'active' : ''}`}
                    onClick={() => {
                      setActiveQueue('creator');
                      setCurrentPage(1);
                    }}
                  >
                    Cola KYB (Organizaciones/ONGs)
                    {counts.kybCount !== null ? ` (${counts.kybCount})` : ''}
                  </button>
                </div>
              </div>

              {/* 3. Table Card (Contains ONLY the Table) */}
              <div className="admin-table-card">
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
                      ) : loadError ? (
                        <tr>
                          <td colSpan={4} className="empty-state" role="alert">
                            {loadError}{' '}
                            <button type="button" className="queue-pill" onClick={refresh}>
                              Reintentar
                            </button>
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
                            <td className="td-ci">{item.ciDocument ?? 'Sin registrar'}</td>
                            <td className="td-date">{item.submissionDate ?? 'Sin envío'}</td>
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
              <DynamicPagination
                currentPage={currentPage}
                totalPages={paginationMeta.totalPages}
                onPageChange={(page) => setCurrentPage(page)}
              />
            </>
          )}

          {!IMPLEMENTED_ADMIN_MENUS.has(activeMenu) && (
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
        isLoadingDocuments={isLoadingDetail}
        documentsError={detailError}
        onRetryDocuments={retryDetail}
        updateError={updateError}
      />
    </div>
  );
};
