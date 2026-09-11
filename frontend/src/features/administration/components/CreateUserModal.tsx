import type { FC, FormEvent } from 'react';
import { useState } from 'react';
import {
  Sprout,
  Building2,
  Shield,
  Clock,
  CheckCircle2,
  AlertCircle,
  Image as ImageIcon,
  X,
  UserPlus,
} from 'lucide-react';
import { usersApi, type UserDto, type CreateUserPayload } from '../../../shared/api/usersApi.ts';

export interface CreateUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (newUser: UserDto) => void;
}

export const CreateUserModal: FC<CreateUserModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const [role, setRole] = useState<'sponsor' | 'creator' | 'admin'>('sponsor');
  const [fullName, setFullName] = useState<string>('');
  const [organizationName, setOrganizationName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [avatarUrl, setAvatarUrl] = useState<string>('');
  const [documentType, setDocumentType] = useState<string>('CI');
  const [documentId, setDocumentId] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [kycStatus, setKycStatus] = useState<'pending' | 'verified'>('pending');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!fullName.trim()) {
      setErrorMessage('El nombre completo es obligatorio.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMessage('Ingresa un correo electrónico válido.');
      return;
    }
    if (password.length < 8) {
      setErrorMessage('La contraseña debe tener al menos 8 caracteres.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: CreateUserPayload = {
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
        role,
        avatarUrl: avatarUrl.trim() || undefined,
        documentType,
        documentId: documentId.trim() || undefined,
        organizationName: role === 'creator' || organizationName ? organizationName.trim() : undefined,
        phone: phone.trim() || undefined,
        kycStatus,
      };

      const newUser = await usersApi.createUser(payload);
      onSuccess(newUser);
      onClose();
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Error al registrar el usuario.';
      setErrorMessage(Array.isArray(msg) ? msg.join(', ') : msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="kyc-modal-overlay" onClick={onClose}>
      <div className="kyc-modal-card create-user-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="kyc-modal-header">
          <div>
            <h2 className="modal-title-bold">Crear Nuevo Usuario</h2>
            <p className="kyc-modal-sub">Registra una nueva cuenta de usuario con rol y estado inicial</p>
          </div>
          <button type="button" className="kyc-modal-close-btn" onClick={onClose} title="Cerrar modal">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="create-user-form">
          {errorMessage && (
            <div className="form-error-banner">
              <AlertCircle size={18} />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Role Pill Selector */}
          <div className="form-group">
            <label className="form-label">Tipo de Usuario / Rol</label>
            <div className="role-selector-pills">
              <button
                type="button"
                className={`role-select-pill ${role === 'sponsor' ? 'active' : ''}`}
                onClick={() => {
                  setRole('sponsor');
                  setDocumentType('CI');
                }}
              >
                <Sprout size={16} />
                <span>Sponsor / Donante</span>
              </button>
              <button
                type="button"
                className={`role-select-pill ${role === 'creator' ? 'active' : ''}`}
                onClick={() => {
                  setRole('creator');
                  setDocumentType('NIT');
                }}
              >
                <Building2 size={16} />
                <span>Creador (ONG / Empresa)</span>
              </button>
              <button
                type="button"
                className={`role-select-pill ${role === 'admin' ? 'active' : ''}`}
                onClick={() => setRole('admin')}
              >
                <Shield size={16} />
                <span>Administrador</span>
              </button>
            </div>
          </div>

          <div className="form-row-2col">
            <div className="form-group">
              <label className="form-label">
                Nombre Completo <span className="req">*</span>
              </label>
              <input
                type="text"
                className="form-input"
                placeholder="Ej. Ana Flores Mamani"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">
                Correo Electrónico <span className="req">*</span>
              </label>
              <input
                type="email"
                className="form-input"
                placeholder="usuario@brotar.bo"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          {role === 'creator' && (
            <div className="form-group">
              <label className="form-label">Nombre de Organización / ONG</label>
              <input
                type="text"
                className="form-input"
                placeholder="Ej. Fundación EcoHumedal Bolivia"
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
              />
            </div>
          )}

          {/* Profile Picture / Avatar Field */}
          <div className="form-group">
            <label className="form-label">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <ImageIcon size={15} />
                <span>URL de Foto de Perfil / Avatar (Opcional)</span>
              </span>
            </label>
            <input
              type="url"
              className="form-input"
              placeholder="https://images.unsplash.com/photo-... o URL de imagen"
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
            />
          </div>

          <div className="form-row-2col">
            <div className="form-group">
              <label className="form-label">
                Contraseña Inicial <span className="req">*</span>
              </label>
              <input
                type="password"
                className="form-input"
                placeholder="Mínimo 8 caracteres"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Teléfono de Contacto</label>
              <input
                type="text"
                className="form-input"
                placeholder="+591 71234567"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          </div>

          <div className="form-row-2col">
            <div className="form-group">
              <label className="form-label">Tipo de Documento</label>
              <select
                className="form-select"
                value={documentType}
                onChange={(e) => setDocumentType(e.target.value)}
              >
                <option value="CI">Cédula de Identidad (CI)</option>
                <option value="NIT">NIT (Empresa / ONG)</option>
                <option value="PASSPORT">Pasaporte Extranjero</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Número de Documento</label>
              <input
                type="text"
                className="form-input"
                placeholder={documentType === 'NIT' ? '1029384756' : '14780462 LP'}
                value={documentId}
                onChange={(e) => setDocumentId(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Estado Inicial KYC</label>
            <div className="kyc-state-options">
              <label className="radio-option">
                <input
                  type="radio"
                  name="kycStatus"
                  value="pending"
                  checked={kycStatus === 'pending'}
                  onChange={() => setKycStatus('pending')}
                />
                <Clock size={16} className="radio-icon text-amber" />
                <span>Pendiente de Verificación</span>
              </label>
              <label className="radio-option">
                <input
                  type="radio"
                  name="kycStatus"
                  value="verified"
                  checked={kycStatus === 'verified'}
                  onChange={() => setKycStatus('verified')}
                />
                <CheckCircle2 size={16} className="radio-icon text-emerald" />
                <span>Verificado Directo (KYC Aprobado)</span>
              </label>
            </div>
          </div>

          <div className="kyc-modal-actions form-actions-footer">
            <button
              type="button"
              className="action-btn secondary"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="action-btn primary btn-submit-create"
              disabled={isSubmitting}
            >
              <UserPlus size={16} />
              <span>{isSubmitting ? 'Creando Usuario...' : 'Crear Usuario'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
