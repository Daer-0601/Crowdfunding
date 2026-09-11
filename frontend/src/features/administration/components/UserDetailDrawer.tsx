import type { FC } from 'react';
import { useState, useEffect } from 'react';
import {
  User as UserIcon,
  FileText,
  SlidersHorizontal,
  CheckCircle2,
  FileQuestion,
  XCircle,
  ArrowRight,
  X,
  Mail,
  Phone,
  Calendar,
  Building2,
  Shield,
  FileCheck2,
  Clock,
  UserX,
  UserCheck,
} from 'lucide-react';
import type { UserDto } from '../../../shared/api/usersApi.ts';
import { usersApi, type KycStatusType } from '../../../shared/api/usersApi.ts';
import { KycStatusBadge } from './KycStatusBadge.tsx';

export interface UserDetailDrawerProps {
  isOpen: boolean;
  user: UserDto | null;
  onClose: () => void;
  onNavigateToKyc?: (user: UserDto) => void;
  onUserUpdated?: (updatedUser: UserDto) => void;
  onDeactivateUser?: (user: UserDto) => void;
}

export const UserDetailDrawer: FC<UserDetailDrawerProps> = ({
  isOpen,
  user,
  onClose,
  onNavigateToKyc,
  onUserUpdated,
  onDeactivateUser,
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
    .map((w: string) => w[0].toUpperCase())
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
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.fullName}
                className="user-avatar-image"
                onError={(e) => {
                  // Fallback to text initials if avatar url fails
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
            ) : (
              <div className="user-avatar-large">
                <span>{initials || 'U'}</span>
              </div>
            )}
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
            <X size={20} />
          </button>
        </div>

        {/* Action success alert */}
        {actionSuccessMessage && (
          <div className="drawer-alert-banner">
            <CheckCircle2 size={16} />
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
            <UserIcon size={16} />
            <span>Datos de Cuenta</span>
          </button>
          <button
            type="button"
            className={`drawer-tab-btn ${activeTab === 'kyc' ? 'active' : ''}`}
            onClick={() => setActiveTab('kyc')}
          >
            <FileText size={16} />
            <span>KYC / Documentos</span>
          </button>
          <button
            type="button"
            className={`drawer-tab-btn ${activeTab === 'auditoria' ? 'active' : ''}`}
            onClick={() => setActiveTab('auditoria')}
          >
            <SlidersHorizontal size={16} />
            <span>Acciones</span>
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
                  <span className="field-label">
                    <UserIcon size={14} />
                    <span>Nombre Completo</span>
                  </span>
                  <span className="field-value highlight">{user.fullName}</span>
                </div>

                {user.organizationName && (
                  <div className="detail-field-item">
                    <span className="field-label">
                      <Building2 size={14} />
                      <span>Nombre de Organización / Razón Social</span>
                    </span>
                    <span className="field-value">{user.organizationName}</span>
                  </div>
                )}

                <div className="detail-field-item">
                  <span className="field-label">
                    <Mail size={14} />
                    <span>Correo Electrónico</span>
                  </span>
                  <span className="field-value">{user.email}</span>
                </div>

                <div className="detail-field-item">
                  <span className="field-label">
                    <Phone size={14} />
                    <span>Teléfono de Contacto</span>
                  </span>
                  <span className="field-value">{user.phone || 'No registrado'}</span>
                </div>

                <div className="detail-field-item">
                  <span className="field-label">
                    <FileCheck2 size={14} />
                    <span>Documento / CI / NIT</span>
                  </span>
                  <span className="field-value">
                    {user.documentId ? `${user.documentType || 'CI'}: ${user.documentId}` : 'No registrado'}
                  </span>
                </div>

                <div className="detail-field-item">
                  <span className="field-label">
                    <Shield size={14} />
                    <span>Estado de la Cuenta</span>
                  </span>
                  <span className="field-value status-indicator">
                    <span className="status-dot-active"></span>
                    <span>Activa en plataforma</span>
                  </span>
                </div>

                <div className="detail-field-item">
                  <span className="field-label">
                    <Calendar size={14} />
                    <span>Fecha de Registro</span>
                  </span>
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
                      <Clock size={13} style={{ display: 'inline', marginRight: '4px' }} />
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
                      <Calendar size={13} style={{ display: 'inline', marginRight: '4px' }} />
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
                    <FileText size={32} className="text-emerald" />
                    <span>{user.documentId || 'Documento adjunto'}</span>
                  </div>
                </div>

                <div className="document-card">
                  <span className="doc-type-tag">Reverso / NIT Verificado</span>
                  <div className="doc-placeholder-box">
                    <FileCheck2 size={32} className="text-emerald" />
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
                    <CheckCircle2 size={18} />
                    <span>Aprobar Verificación (Marcar Verificado)</span>
                  </button>

                  <button
                    type="button"
                    className="drawer-action-btn btn-request-docs"
                    disabled={isUpdatingStatus || user.kycStatus === 'requires_documentation'}
                    onClick={() => handleQuickStatusChange('requires_documentation', 'Se solicita documento legible o actualizado.')}
                  >
                    <FileQuestion size={18} />
                    <span>Solicitar Más Documentación</span>
                  </button>

                  <button
                    type="button"
                    className="drawer-action-btn btn-reject"
                    disabled={isUpdatingStatus || user.kycStatus === 'rejected'}
                    onClick={() => handleQuickStatusChange('rejected', 'Documentación inválida o rechazada.')}
                  >
                    <XCircle size={18} />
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
                    <ArrowRight size={16} />
                  </button>
                </div>
              )}

              {/* Account Logical Deactivation & Reactivation */}
              <div className="detail-section-title" style={{ marginTop: '24px' }}>
                Gestión de Acceso a Plataforma
              </div>

              <div className="quick-actions-card account-status-action-card">
                <div className="status-action-header">
                  <span className="field-label">Estado de Cuenta</span>
                  <span className={`account-status-pill ${user.status === 'inactive' ? 'status-inactive' : 'status-active'}`}>
                    {user.status === 'inactive' ? 'Inactivo / Dado de Baja' : 'Activo en Plataforma'}
                  </span>
                </div>
                <p className="actions-card-desc" style={{ marginTop: '8px' }}>
                  {user.status === 'inactive'
                    ? 'La cuenta se encuentra inhabilitada. Puedes reactivarla para restablecer el acceso del usuario.'
                    : 'Puedes dar de baja lógicamente esta cuenta para suspender su acceso sin borrar su historial.'}
                </p>

                {onDeactivateUser && (
                  <button
                    type="button"
                    className={`drawer-action-btn ${user.status === 'inactive' ? 'btn-reactivate-drawer' : 'btn-deactivate-drawer'}`}
                    onClick={() => {
                      onDeactivateUser(user);
                    }}
                  >
                    {user.status === 'inactive' ? (
                      <>
                        <UserCheck size={18} />
                        <span>Reactivar Cuenta de Usuario</span>
                      </>
                    ) : (
                      <>
                        <UserX size={18} />
                        <span>Dar de Baja Usuario</span>
                      </>
                    )}
                  </button>
                )}
              </div>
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
