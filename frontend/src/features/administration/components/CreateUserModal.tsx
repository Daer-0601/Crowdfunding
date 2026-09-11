import type { FC, FormEvent } from 'react';
import { useState } from 'react';
import {
  Sprout,
  Building2,
  Shield,
  Clock,
  CheckCircle2,
  AlertCircle,
  X,
  UserPlus,
  RefreshCw,
  Copy,
  Check,
  KeyRound,
  Mail,
  User as UserIcon,
} from 'lucide-react';
import { usersApi, type UserDto, type CreateUserPayload } from '../../../shared/api/usersApi.ts';
import { generateTemporaryPassword } from '../../../shared/utils/passwordGenerator.ts';
import { ImageUploader } from '../../../shared/components/ui/ImageUploader/ImageUploader.tsx';
import { PhoneInputWithCountry } from '../../../shared/components/ui/PhoneInput/PhoneInputWithCountry.tsx';
import { DocumentInput } from '../../../shared/components/ui/DocumentInput/DocumentInput.tsx';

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
  const [temporaryPassword, setTemporaryPassword] = useState<string>(() => generateTemporaryPassword());
  const [copiedPassword, setCopiedPassword] = useState<boolean>(false);
  const [avatarUrl, setAvatarUrl] = useState<string>('');
  const [documentType, setDocumentType] = useState<string>('CI');
  const [documentId, setDocumentId] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [kycStatus, setKycStatus] = useState<'pending' | 'verified'>('pending');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleRegeneratePassword = () => {
    setTemporaryPassword(generateTemporaryPassword());
    setCopiedPassword(false);
  };

  const handleCopyPassword = async () => {
    try {
      await navigator.clipboard.writeText(temporaryPassword);
      setCopiedPassword(true);
      setTimeout(() => setCopiedPassword(false), 2000);
    } catch {
      // Fallback
    }
  };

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

    setIsSubmitting(true);
    try {
      const payload: CreateUserPayload = {
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        password: temporaryPassword,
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
        {/* Modal Header */}
        <div className="kyc-modal-header">
          <div>
            <h2 className="modal-title-bold">Crear Nuevo Usuario</h2>
            <p className="kyc-modal-sub">Registra una nueva cuenta de usuario con rol y credenciales seguras</p>
          </div>
          <button type="button" className="kyc-modal-close-btn" onClick={onClose} title="Cerrar modal (Esc)">
            <X size={20} />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="create-user-form">
          {errorMessage && (
            <div className="form-error-banner">
              <AlertCircle size={18} />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* 1. Role Pill Selector (Well-aligned grid) */}
          <div className="form-group">
            <label className="form-label">Tipo de Usuario / Rol</label>
            <div className="role-selector-aligned-grid">
              <button
                type="button"
                className={`role-select-card-pill ${role === 'sponsor' ? 'active' : ''}`}
                onClick={() => {
                  setRole('sponsor');
                  setDocumentType('CI');
                }}
              >
                <div className="role-pill-icon-box">
                  <Sprout size={18} />
                </div>
                <div className="role-pill-text-wrap">
                  <span className="role-pill-title">Sponsor / Donante</span>
                  <span className="role-pill-desc">Persona natural / aportante</span>
                </div>
              </button>

              <button
                type="button"
                className={`role-select-card-pill ${role === 'creator' ? 'active' : ''}`}
                onClick={() => {
                  setRole('creator');
                  setDocumentType('NIT');
                }}
              >
                <div className="role-pill-icon-box">
                  <Building2 size={18} />
                </div>
                <div className="role-pill-text-wrap">
                  <span className="role-pill-title">Creador (ONG / Empresa)</span>
                  <span className="role-pill-desc">Gestor de proyectos verdes</span>
                </div>
              </button>

              <button
                type="button"
                className={`role-select-card-pill ${role === 'admin' ? 'active' : ''}`}
                onClick={() => setRole('admin')}
              >
                <div className="role-pill-icon-box">
                  <Shield size={18} />
                </div>
                <div className="role-pill-text-wrap">
                  <span className="role-pill-title">Administrador</span>
                  <span className="role-pill-desc">Acceso a panel y auditoría</span>
                </div>
              </button>
            </div>
          </div>

          {/* 2. Full Name & Email Row */}
          <div className="form-row-2col">
            <div className="form-group">
              <label className="form-label">
                <UserIcon size={14} />
                <span>Nombre Completo</span>
                <span className="req">*</span>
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
                <Mail size={14} />
                <span>Correo Electrónico</span>
                <span className="req">*</span>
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

          {/* 3. Organization Name (if Creator) */}
          {role === 'creator' && (
            <div className="form-group">
              <label className="form-label">
                <Building2 size={14} />
                <span>Nombre de Organización / Razón Social (ONG / Empresa)</span>
              </label>
              <input
                type="text"
                className="form-input"
                placeholder="Ej. Fundación EcoHumedal Bolivia"
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
              />
            </div>
          )}

          {/* 4. Reusable Image Uploader for Avatar */}
          <div className="form-group">
            <ImageUploader
              label="Foto de Perfil / Avatar del Usuario (Opcional)"
              value={avatarUrl}
              onChange={(imgUrl) => setAvatarUrl(imgUrl || '')}
              maxSizeMb={4}
            />
          </div>

          {/* 5. Document Input with Department Extensions / Foreign Prefixes */}
          <div className="form-group">
            <DocumentInput
              documentType={documentType}
              onDocumentTypeChange={setDocumentType}
              documentId={documentId}
              onDocumentIdChange={setDocumentId}
              label="Documento de Identificación (CI / NIT / Pasaporte)"
            />
          </div>

          {/* 6. Phone Input with Country Code Selector */}
          <div className="form-group">
            <PhoneInputWithCountry
              label="Teléfono de Contacto Móvil"
              value={phone}
              onChange={setPhone}
              placeholder="71234567"
            />
          </div>

          {/* 7. Auto-Generated Temporary Password (Secure & Friendly) */}
          <div className="form-group">
            <div className="label-with-hint">
              <label className="form-label">
                <KeyRound size={14} />
                <span>Contraseña Temporal Generada</span>
              </label>
              <span className="field-hint-tag">Autogenerada y Segura</span>
            </div>
            <div className="generated-password-box">
              <code className="password-code-display">{temporaryPassword}</code>
              <div className="password-actions-group">
                <button
                  type="button"
                  className="btn-password-util"
                  onClick={handleRegeneratePassword}
                  title="Generar otra contraseña temporal"
                >
                  <RefreshCw size={15} />
                  <span>Regenerar</span>
                </button>
                <button
                  type="button"
                  className={`btn-password-util ${copiedPassword ? 'copied' : ''}`}
                  onClick={handleCopyPassword}
                  title="Copiar contraseña al portapapeles"
                >
                  {copiedPassword ? <Check size={15} /> : <Copy size={15} />}
                  <span>{copiedPassword ? 'Copiada' : 'Copiar'}</span>
                </button>
              </div>
            </div>
            <span className="password-instruction-note">
              El usuario podrá usar esta clave temporal y cambiarla en su primer inicio de sesión.
            </span>
          </div>

          {/* 8. Initial KYC State Selection */}
          <div className="form-group">
            <label className="form-label">Estado Inicial de Verificación KYC</label>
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

          {/* Modal Footer Actions */}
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
