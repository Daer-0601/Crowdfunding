import type { FC } from 'react';
import { useState } from 'react';
import { useUsersManagement, type UserSortField } from '../hooks/useUsersManagement.ts';
import { KycStatusBadge } from './KycStatusBadge.tsx';
import { UserDetailModal } from './UserDetailModal.tsx';
import type { UserDto } from '../../../shared/api/usersApi.ts';

export interface AdminUsersViewProps {
  onNavigateToKyc: (user?: UserDto) => void;
}

export const AdminUsersView: FC<AdminUsersViewProps> = ({ onNavigateToKyc }) => {
  const {
    selectedRole,
    setSelectedRole,
    selectedKycStatus,
    setSelectedKycStatus,
    searchQuery,
    setSearchQuery,
    currentPage,
    setCurrentPage,
    paginationMeta,
    users,
    sortField,
    sortDirection,
    handleSort,
    isLoading,
    selectedUser,
    isDetailModalOpen,
    setIsDetailModalOpen,
    handleOpenUserDetail,
  } = useUsersManagement();

  const [showKycFilterDropdown, setShowKycFilterDropdown] = useState<boolean>(false);

  const renderSortIndicator = (field: UserSortField) => {
    if (sortField !== field) {
      return <span className="sort-icon-idle">↕</span>;
    }
    return <span className="sort-icon-active">{sortDirection === 'asc' ? '▲' : '▼'}</span>;
  };

  return (
    <div className="admin-users-view">
      {/* Top Title & Filters Card */}
      <div className="verification-card">
        <div className="card-header-intro">
          <div className="card-header-top-row">
            <div>
              <h1 className="card-title">Gestión de Usuarios</h1>
              <p className="card-subtitle">
                Administra todos los usuarios registrados, roles de plataforma y estado de verificación
              </p>
            </div>
            <button
              type="button"
              className="queue-pill active btn-quick-kyc"
              onClick={() => onNavigateToKyc()}
            >
              <span>Ir a Cola KYC</span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </div>

        {/* Top Unified Controls Bar: Search + Filters + Role Pills */}
        <div className="unified-top-toolbar">
          {/* Search Input & KYC Filter */}
          <div className="search-filter-row">
            <div className="search-input-wrapper">
              <svg className="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text"
                placeholder="Buscar por nombre, correo o CI..."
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
                className={`filter-btn ${showKycFilterDropdown ? 'active' : ''}`}
                onClick={() => setShowKycFilterDropdown(!showKycFilterDropdown)}
                title="Filtrar por estado KYC"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
                </svg>
              </button>

              {showKycFilterDropdown && (
                <div className="filter-menu">
                  <button
                    type="button"
                    className={`filter-option ${selectedKycStatus === 'all' ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedKycStatus('all');
                      setShowKycFilterDropdown(false);
                    }}
                  >
                    Todos los estados KYC
                  </button>
                  <button
                    type="button"
                    className={`filter-option ${selectedKycStatus === 'verified' ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedKycStatus('verified');
                      setShowKycFilterDropdown(false);
                    }}
                  >
                    Verificados
                  </button>
                  <button
                    type="button"
                    className={`filter-option ${selectedKycStatus === 'pending' ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedKycStatus('pending');
                      setShowKycFilterDropdown(false);
                    }}
                  >
                    Pendientes
                  </button>
                  <button
                    type="button"
                    className={`filter-option ${selectedKycStatus === 'requires_documentation' ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedKycStatus('requires_documentation');
                      setShowKycFilterDropdown(false);
                    }}
                  >
                    Requiere Documentación
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Role Filters */}
          <div className="queue-pill-group role-pills-row">
            <button
              type="button"
              className={`queue-pill ${selectedRole === 'all' ? 'active' : ''}`}
              onClick={() => {
                setSelectedRole('all');
                setCurrentPage(1);
              }}
            >
              Todos los Usuarios
            </button>
            <button
              type="button"
              className={`queue-pill ${selectedRole === 'creator' ? 'active' : ''}`}
              onClick={() => {
                setSelectedRole('creator');
                setCurrentPage(1);
              }}
            >
              Creadores (ONGs)
            </button>
            <button
              type="button"
              className={`queue-pill ${selectedRole === 'sponsor' ? 'active' : ''}`}
              onClick={() => {
                setSelectedRole('sponsor');
                setCurrentPage(1);
              }}
            >
              Sponsors / Donantes
            </button>
            <button
              type="button"
              className={`queue-pill ${selectedRole === 'admin' ? 'active' : ''}`}
              onClick={() => {
                setSelectedRole('admin');
                setCurrentPage(1);
              }}
            >
              Administradores
            </button>
          </div>
        </div>

        {/* Users Table with Clickable Sorting Columns */}
        <div className="verification-table-container">
          <table className="verification-table">
            <thead>
              <tr>
                <th
                  style={{ width: '32%', cursor: 'pointer' }}
                  onClick={() => handleSort('name')}
                  className="th-sortable"
                  title="Ordenar por Nombre"
                >
                  <div className="th-content">
                    <span>Usuario / Organización</span>
                    {renderSortIndicator('name')}
                  </div>
                </th>
                <th
                  style={{ width: '16%', cursor: 'pointer' }}
                  onClick={() => handleSort('role')}
                  className="th-sortable"
                  title="Ordenar por Rol"
                >
                  <div className="th-content">
                    <span>Rol</span>
                    {renderSortIndicator('role')}
                  </div>
                </th>
                <th
                  style={{ width: '18%', cursor: 'pointer' }}
                  onClick={() => handleSort('documentId')}
                  className="th-sortable"
                  title="Ordenar por Documento / CI"
                >
                  <div className="th-content">
                    <span>Documento / CI</span>
                    {renderSortIndicator('documentId')}
                  </div>
                </th>
                <th
                  style={{ width: '18%', cursor: 'pointer' }}
                  onClick={() => handleSort('kycStatus')}
                  className="th-sortable"
                  title="Ordenar por Estado KYC"
                >
                  <div className="th-content">
                    <span>Estado KYC</span>
                    {renderSortIndicator('kycStatus')}
                  </div>
                </th>
                <th style={{ width: '16%', textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="empty-state">
                    <div className="loading-spinner-row">
                      <span className="spinner-dot"></span> Cargando usuarios de la plataforma...
                    </div>
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="empty-state">
                    No se encontraron usuarios con los filtros seleccionados.
                  </td>
                </tr>
              ) : (
                users.map((u: UserDto) => (
                  <tr key={u.id} className="verification-row" onClick={() => handleOpenUserDetail(u)}>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <strong style={{ color: '#0f172a' }}>{u.organizationName || u.fullName}</strong>
                        <span style={{ fontSize: '0.8rem', color: '#64748b' }}>{u.email}</span>
                      </div>
                    </td>
                    <td>
                      <span className={`role-badge ${u.role}`}>
                        {u.role === 'admin' ? 'Admin' : u.role === 'creator' ? 'Creador' : 'Sponsor'}
                      </span>
                    </td>
                    <td>
                      <span style={{ fontWeight: 500, color: '#334155' }}>
                        {u.documentId || (u.phone ? `CI ${u.phone.replace(/[^0-9]/g, '').slice(0, 8)} LP` : '—')}
                      </span>
                    </td>
                    <td>
                      <KycStatusBadge status={u.kycStatus} />
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="btn-table-action"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenUserDetail(u);
                        }}
                      >
                        Ver Ficha
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          <div className="table-card-accent-footer"></div>
        </div>
      </div>

      {/* Sole Bottom Bar: Pagination */}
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

      {/* User Detail Modal */}
      <UserDetailModal
        isOpen={isDetailModalOpen}
        user={selectedUser}
        onClose={() => setIsDetailModalOpen(false)}
        onNavigateToKyc={onNavigateToKyc}
      />
    </div>
  );
};
