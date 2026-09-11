import type { FC } from 'react';
import type { UserDto } from '../../../shared/api/usersApi.ts';
import { KycStatusBadge } from './KycStatusBadge.tsx';

export interface UserDetailModalProps {
  isOpen: boolean;
  user: UserDto | null;
  onClose: () => void;
  onNavigateToKyc?: (user: UserDto) => void;
}

export const UserDetailModal: FC<UserDetailModalProps> = ({
  isOpen,
  user,
  onClose,
  onNavigateToKyc,
}) => {
  if (!isOpen || !user) return null;

  return (
    <div className="kyc-modal-overlay" onClick={onClose}>
      <div className="kyc-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="kyc-modal-header">
          <div>
            <h2>Detalles del Usuario</h2>
            <p className="kyc-modal-sub">Información general de cuenta y estado en la plataforma</p>
          </div>
          <button className="kyc-modal-close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="kyc-modal-body">
          <div className="kyc-info-grid">
            <div className="kyc-info-block">
              <span className="info-label">Nombre Completo</span>
              <span className="info-value">{user.fullName}</span>
            </div>

            <div className="kyc-info-block">
              <span className="info-label">Correo Electrónico</span>
              <span className="info-value">{user.email}</span>
            </div>

            <div className="kyc-info-block">
              <span className="info-label">Rol del Usuario</span>
              <span className="info-value role-tag">
                {user.role === 'admin' ? 'Administrador' : user.role === 'creator' ? 'Creador' : 'Sponsor / Donante'}
              </span>
            </div>

            <div className="kyc-info-block">
              <span className="info-label">Estado de Cuenta</span>
              <span className="info-value">{user.status === 'active' ? '🟢 Activo' : '🔴 Suspendido'}</span>
            </div>

            <div className="kyc-info-block">
              <span className="info-label">Documento de Identidad / NIT</span>
              <span className="info-value">{user.documentId || 'No registrado'}</span>
            </div>

            <div className="kyc-info-block">
              <span className="info-label">Estado KYC</span>
              <div style={{ marginTop: '4px' }}>
                <KycStatusBadge status={user.kycStatus} />
              </div>
            </div>

            {user.organizationName && (
              <div className="kyc-info-block" style={{ gridColumn: 'span 2' }}>
                <span className="info-label">Organización / Entidad (KYB)</span>
                <span className="info-value">{user.organizationName}</span>
              </div>
            )}

            <div className="kyc-info-block">
              <span className="info-label">Fecha de Registro</span>
              <span className="info-value">
                {new Date(user.createdAt).toLocaleDateString('es-ES', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </span>
            </div>

            {user.kycSubmittedAt && (
              <div className="kyc-info-block">
                <span className="info-label">Último Envío KYC</span>
                <span className="info-value">
                  {new Date(user.kycSubmittedAt).toLocaleDateString('es-ES', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </span>
              </div>
            )}
          </div>

          {user.kycNotes && (
            <div className="kyc-notes-box">
              <span className="info-label">Observaciones de Auditoría:</span>
              <p style={{ margin: '4px 0 0 0', fontSize: '0.9rem', color: '#475569' }}>{user.kycNotes}</p>
            </div>
          )}
        </div>

        <div className="kyc-modal-actions">
          <button type="button" className="action-btn secondary" onClick={onClose}>
            Cerrar
          </button>
          {onNavigateToKyc && (
            <button
              type="button"
              className="action-btn primary"
              onClick={() => {
                onClose();
                onNavigateToKyc(user);
              }}
            >
              Auditar Verificación KYC
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
