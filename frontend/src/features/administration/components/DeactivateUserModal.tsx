import type { FC } from 'react';
import { useState, useEffect } from 'react';
import {
  UserX,
  UserCheck,
  AlertTriangle,
  CheckCircle2,
  X,
  Loader2,
  ShieldAlert,
} from 'lucide-react';
import { usersApi, type UserDto } from '../../../shared/api/usersApi.ts';

export interface DeactivateUserModalProps {
  isOpen: boolean;
  user: UserDto | null;
  onClose: () => void;
  onSuccess: (updatedUser: UserDto) => void;
}

export const DeactivateUserModal: FC<DeactivateUserModalProps> = ({
  isOpen,
  user,
  onClose,
  onSuccess,
}) => {
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [isSuccess, setIsSuccess] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isDeactivating = user ? user.status !== 'inactive' : true;

  useEffect(() => {
    if (isOpen) {
      setIsProcessing(false);
      setProgress(0);
      setStatusMessage('');
      setIsSuccess(false);
      setErrorMessage(null);
    }
  }, [isOpen, user]);

  if (!isOpen || !user) return null;

  const handleConfirm = async () => {
    setIsProcessing(true);
    setErrorMessage(null);
    setProgress(15);
    setStatusMessage(
      isDeactivating
        ? 'Validando permisos y revocando sesiones activas...'
        : 'Verificando cuenta y habilitando credenciales...'
    );

    try {
      // Step 1: simulated quick session/permission validation
      await new Promise((res) => setTimeout(res, 400));
      setProgress(55);
      setStatusMessage(
        isDeactivating
          ? 'Actualizando estado lógico en base de datos...'
          : 'Reactivando accesos en base de datos...'
      );

      // Step 2: actual API call
      const targetStatus = isDeactivating ? 'inactive' : 'active';
      const updatedUser = await usersApi.updateUserStatus(user.id, targetStatus);

      // Step 3: finalize simulator
      setProgress(100);
      setIsSuccess(true);
      setStatusMessage(
        isDeactivating
          ? '¡Usuario dado de baja exitosamente!'
          : '¡Usuario reactivado exitosamente!'
      );

      // Short delay to let user see 100% completion
      setTimeout(() => {
        onSuccess(updatedUser);
        onClose();
      }, 700);
    } catch (err: any) {
      setIsProcessing(false);
      const msg = err.response?.data?.message || err.message || 'Error al procesar la solicitud.';
      setErrorMessage(Array.isArray(msg) ? msg.join(', ') : msg);
    }
  };

  return (
    <div className="kyc-modal-overlay" onClick={() => !isProcessing && onClose()}>
      <div className="deactivate-modal-card" onClick={(e) => e.stopPropagation()}>
        {/* Modal Header */}
        <div className={`deactivate-modal-header ${isDeactivating ? 'header-danger' : 'header-success'}`}>
          <div className="deactivate-header-icon-box">
            {isDeactivating ? <UserX size={22} /> : <UserCheck size={22} />}
          </div>
          <div className="deactivate-header-title-wrap">
            <h3 className="deactivate-modal-title">
              {isDeactivating ? 'Dar de Baja Usuario' : 'Reactivar Usuario'}
            </h3>
            <span className="deactivate-modal-sub">
              {isDeactivating
                ? 'Inhabilitación lógica de acceso a la plataforma'
                : 'Reestablecimiento de acceso a la plataforma'}
            </span>
          </div>
          {!isProcessing && (
            <button
              type="button"
              className="kyc-modal-close-btn"
              onClick={onClose}
              title="Cerrar"
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Modal Body */}
        <div className="deactivate-modal-body">
          {/* User Info Capsule */}
          <div className="deactivate-user-capsule">
            <div className="capsule-avatar-circle">
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.fullName} className="capsule-avatar-img" />
              ) : (
                <span>{user.fullName.charAt(0).toUpperCase()}</span>
              )}
            </div>
            <div className="capsule-user-details">
              <span className="capsule-name">{user.fullName}</span>
              <span className="capsule-meta">{user.email} • Rol: {user.role}</span>
            </div>
          </div>

          {errorMessage && (
            <div className="form-error-banner">
              <AlertTriangle size={16} />
              <span>{errorMessage}</span>
            </div>
          )}

          {!isProcessing ? (
            <div className="deactivate-warning-box">
              <div className="warning-icon-col">
                {isDeactivating ? (
                  <ShieldAlert size={20} className="text-rose" />
                ) : (
                  <CheckCircle2 size={20} className="text-emerald" />
                )}
              </div>
              <div className="warning-text-col">
                <span className="warning-title">
                  {isDeactivating ? '¿Estás seguro de dar de baja?' : '¿Confirmar reactivación?'}
                </span>
                <p className="warning-desc">
                  {isDeactivating
                    ? `El usuario ${user.fullName} no podrá iniciar sesión ni realizar transacciones mientras se encuentre dado de baja. La información histórica se mantendrá intacta y podrás reactivarlo en cualquier momento.`
                    : `El usuario ${user.fullName} recuperará sus permisos de inicio de sesión y operación en la plataforma.`}
                </p>
              </div>
            </div>
          ) : (
            /* Process Simulator / Progress Bar */
            <div className="process-simulator-container">
              <div className="simulator-header-row">
                <span className="simulator-status-text">
                  {isSuccess ? (
                    <span className="status-success-inline">
                      <CheckCircle2 size={16} />
                      {statusMessage}
                    </span>
                  ) : (
                    <span className="status-loading-inline">
                      <Loader2 size={16} className="spin-icon" />
                      {statusMessage}
                    </span>
                  )}
                </span>
                <span className="simulator-percent-badge">{progress}%</span>
              </div>

              <div className="simulator-progress-track">
                <div
                  className={`simulator-progress-bar ${isDeactivating ? 'bar-rose' : 'bar-emerald'} ${isSuccess ? 'bar-done' : ''}`}
                  style={{ width: `${progress}%` }}
                />
              </div>

              <div className="simulator-steps-indicator">
                <div className={`step-dot ${progress >= 15 ? 'active' : ''}`}>1. Validar</div>
                <div className={`step-dot ${progress >= 55 ? 'active' : ''}`}>2. Base de Datos</div>
                <div className={`step-dot ${progress >= 100 ? 'active' : ''}`}>3. Finalizar</div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        {!isProcessing && (
          <div className="deactivate-modal-footer">
            <button
              type="button"
              className="action-btn secondary"
              onClick={onClose}
            >
              Cancelar
            </button>

            <button
              type="button"
              className={`action-btn ${isDeactivating ? 'btn-danger-confirm' : 'primary'}`}
              onClick={handleConfirm}
            >
              {isDeactivating ? (
                <>
                  <UserX size={16} />
                  <span>Confirmar Baja</span>
                </>
              ) : (
                <>
                  <UserCheck size={16} />
                  <span>Confirmar Reactivación</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
