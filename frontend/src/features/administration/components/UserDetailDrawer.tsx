import type { FC } from 'react';
import { useState, useEffect } from 'react';
import type { UserDto } from '../../../shared/api/usersApi.ts';
import { usersApi, type KycStatusType } from '../../../shared/api/usersApi.ts';
import { KycStatusBadge } from './KycStatusBadge.tsx';

export interface UserDetailDrawerProps {
  isOpen: boolean;
  user: UserDto | null;
  onClose: () => void;
  onNavigateToKyc?: (user: UserDto) => void;
  onUserUpdated?: (updatedUser: UserDto) => void;
}

export const UserDetailDrawer: FC<UserDetailDrawerProps> = ({
  isOpen,
  user,
  onClose,
  onNavigateToKyc,
  onUserUpdated,
}) => {
  const [activeTab, setActiveTab] = useState<'info' | 'kyc' | 'auditoria'>('info');
  const [isUpdatingStatus, setIsUpdatingStatus] = useState<boolean>(false);
  const [actionSuccessMessage, setActionSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      setActiveTab('info');
      setActionSuccessMessage(null);
    }
  }, [isOpen, user]);

  if (!isOpen || !user) return null;

  const handleQuickStatusChange = async (newStatus: KycStatusType, notes?: string) => {
    setIsUpdatingStatus(true);
    setActionSuccessMessage(null);
    try {
      const updated = await usersApi.updateKycStatus(user.id, newStatus, notes);
      setActionSuccessMessage(`Estado KYC actualizado a "${newStatus}" con éxito.`);
      if (onUserUpdated) {
        onUserUpdated(updated);
      }
    } catch {
      setActionSuccessMessage('Error al actualizar el estado.');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const initials = (user.organizationName || user.fullName)
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

  return (
    <div className="slide-over-backdrop" onClick={onClose}>
      <aside
        className="slide-over-panel"
        onClick={(e) => e.stopPropagation()}
        aria-label="Detalle de usuario"
      >
        {/* Drawer Header */}
        <div className="slide-over-header">
          <div className="user-header-profile">
            <div className="user-avatar-large">
              <span>{initials || 'U'}</span>
            </div>
            <div className="user-header-info">
              <h2 className="user-header-name">{user.organizationName || user.fullName}</h2>
              <div className="user-header-tags">
                <span className={`role-badge ${user.role}`}>
                  {user.role === 'admin' ? 'Admin' : user.role === 'creator' ? 'Creador' : 'Sponsor'}
                </span>
                <KycStatusBadge status={user.kycStatus} />
              </div>
              <span className="user-header-email">{user.email}</span>
            </div>
          </div>

          <button
            type="button"
            className="drawer-close-btn"
            onClick={onClose}
            title="Cerrar panel (Esc)"
          >
            ✕
          </button>
        </div>

        {/* Action success alert */}
        {actionSuccessMessage && (
          <div className="drawer-alert-banner">
            <span>{actionSuccessMessage}</span>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="drawer-tabs-bar">
          <button
            type="button"
            className={`drawer-tab-btn ${activeTab === 'info' ? 'active' : ''}`}
            onClick={() => setActiveTab('info')}
          >
            👤 Datos de Cuenta
          </button>
          <button
            type="button"
            className={`drawer-tab-btn ${activeTab === 'kyc' ? 'active' : ''}`}
            onClick={() => setActiveTab('kyc')}
          >
            📑 KYC / Documentos
          </button>
          <button
            type="button"
            className={`drawer-tab-btn ${activeTab === 'auditoria' ? 'active' : ''}`}
            onClick={() => setActiveTab('auditoria')}
          >
            ⚙️ Acciones
          </button>
        </div>

        {/* Drawer Scrollable Content Body */}
        <div className="slide-over-body">
          {/* TAB 1: General Info */}
          {activeTab === 'info' && (
            <div className="drawer-tab-content">
              <div className="detail-section-title">Información de Cuenta</div>
              <div className="detail-field-list">
                <div className="detail-field-item">
                  <span className="field-label">Nombre Completo</span>
                  <span className="field-value highlight">{user.fullName}</span>
                </div>

                {user.organizationName && (
                  <div className="detail-field-item">
                    <span className="field-label">Nombre de Organización / Razón Social</span>
                    <span className="field-value">{user.organizationName}</span>
                  </div>
                )}

                <div className="detail-field-item">
                  <span className="field-label">Correo Electrónico</span>
                  <span className="field-value">{user.email}</span>
                </div>

                <div className="detail-field-item">
                  <span className="field-label">Teléfono de Contacto</span>
                  <span className="field-value">{user.phone || 'No registrado'}</span>
                </div>

                <div className="detail-field-item">
                  <span className="field-label">Documento / CI / NIT</span>
                  <span className="field-value">
                    {user.documentId ? `${user.documentType || 'CI'}: ${user.documentId}` : 'No registrado'}
                  </span>
                </div>

                <div className="detail-field-item">
                  <span className="field-label">Estado de la Cuenta</span>
                  <span className="field-value status-indicator">
                    <span className="status-dot-active"></span> Activa en plataforma
                  </span>
                </div>

                <div className="detail-field-item">
                  <span className="field-label">Fecha de Registro</span>
                  <span className="field-value">
                    {new Date(user.createdAt).toLocaleDateString('es-ES', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: KYC Documents */}
          {activeTab === 'kyc' && (
            <div className="drawer-tab-content">
              <div className="detail-section-title">Expediente de Identidad (KYC/KYB)</div>

              <div className="kyc-summary-card">
                <div className="kyc-summary-row">
                  <span className="label">Estado Actual:</span>
                  <KycStatusBadge status={user.kycStatus} />
                </div>
                {user.kycSubmittedAt && (
                  <div className="kyc-summary-row">
                    <span className="label">Fecha de Envío:</span>
                    <span className="value">
                      {new Date(user.kycSubmittedAt).toLocaleDateString('es-ES', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                )}
                {user.kycReviewedAt && (
                  <div className="kyc-summary-row">
                    <span className="label">Última Revisión:</span>
                    <span className="value">
                      {new Date(user.kycReviewedAt).toLocaleDateString('es-ES', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                )}
              </div>

              {/* Document Previews */}
              <div className="document-preview-grid">
                <div className="document-card">
                  <span className="doc-type-tag">Frente del Documento ({user.documentType || 'CI'})</span>
                  <div className="doc-placeholder-box">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="1.5">
                      <rect x="3" y="4" width="18" height="16" rx="2" />
                      <circle cx="9" cy="10" r="2" />
                      <line x1="15" y1="8" x2="17" y2="8" />
                      <line x1="15" y1="12" x2="17" y2="12" />
                      <line x1="7" y1="16" x2="17" y2="16" />
                    </svg>
                    <span>{user.documentId || 'Documento adjunto'}</span>
                  </div>
                </div>

                <div className="document-card">
                  <span className="doc-type-tag">Reverso / NIT Verificado</span>
                  <div className="doc-placeholder-box">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="1.5">
                      <rect x="3" y="4" width="18" height="16" rx="2" />
                      <line x1="7" y1="8" x2="17" y2="8" />
                      <line x1="7" y1="12" x2="17" y2="12" />
                      <line x1="7" y1="16" x2="13" y2="16" />
                    </svg>
                    <span>Reverso verificado</span>
                  </div>
                </div>
              </div>

              {user.kycNotes && (
                <div className="kyc-audit-notes-box">
                  <span className="notes-title">Observaciones de Auditoría</span>
                  <p>{user.kycNotes}</p>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: Audit & Quick Actions */}
          {activeTab === 'auditoria' && (
            <div className="drawer-tab-content">
              <div className="detail-section-title">Acciones de Verificación y Moderación</div>

              <div className="quick-actions-card">
                <p className="actions-card-desc">
                  Puedes actualizar el estado del usuario directamente o saltar a la mesa de verificación con visualizador de documentos completo.
                </p>

                <div className="actions-button-stack">
                  <button
                    type="button"
                    className="drawer-action-btn btn-approve"
                    disabled={isUpdatingStatus || user.kycStatus === 'verified'}
                    onClick={() => handleQuickStatusChange('verified', 'Verificación aprobada por administrador.')}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    <span>Aprobar Verificación (Marcar Verificado)</span>
                  </button>

                  <button
                    type="button"
                    className="drawer-action-btn btn-request-docs"
                    disabled={isUpdatingStatus || user.kycStatus === 'requires_documentation'}
                    onClick={() => handleQuickStatusChange('requires_documentation', 'Se solicita documento legible o actualizado.')}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <polyline points="14 2 14 8 20 8" />
                      <line x1="12" y1="18" x2="12" y2="12" />
                      <line x1="9" y1="15" x2="15" y2="15" />
                    </svg>
                    <span>Solicitar Más Documentación</span>
                  </button>

                  <button
                    type="button"
                    className="drawer-action-btn btn-reject"
                    disabled={isUpdatingStatus || user.kycStatus === 'rejected'}
                    onClick={() => handleQuickStatusChange('rejected', 'Documentación inválida o rechazada.')}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="15" y1="9" x2="9" y2="15" />
                      <line x1="9" y1="9" x2="15" y2="15" />
                    </svg>
                    <span>Rechazar Verificación</span>
                  </button>
                </div>
              </div>

              {onNavigateToKyc && (
                <div className="drawer-full-kyc-link-box">
                  <button
                    type="button"
                    className="btn-full-kyc-audit"
                    onClick={() => {
                      onClose();
                      onNavigateToKyc(user);
                    }}
                  >
                    <span>Ir a Mesa de Auditoría KYC</span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M5 12h14M12 5l7 7-7 7" />
                    </svg>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        <div className="slide-over-footer">
          <span className="drawer-footer-id">ID: {user.id.slice(0, 13)}...</span>
          <button type="button" className="action-btn secondary btn-close-drawer" onClick={onClose}>
            Cerrar Panel
          </button>
        </div>
      </aside>
    </div>
  );
};
