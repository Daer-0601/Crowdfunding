import type { FC, FormEvent } from 'react';
import { useState, useEffect, useCallback } from 'react';
import {
  User as UserIcon,
  ShieldCheck,
  ShieldAlert,
  Clock,
  AlertTriangle,
  Building2,
  Users,
  Copy,
  Check,
  Plus,
  KeyRound,
  Lock,
  Shield,
  Loader2,
  Settings2,
  Sprout,
  FolderKanban,
} from 'lucide-react';
import { useAuth } from '../auth/context/useAuth.ts';
import { usersApi, type UserDto } from '../../shared/api/usersApi.ts';
import {
  organizationsApi,
  type OrganizationItem,
} from '../../shared/api/organizationsApi.ts';
import { getApiErrorMessage } from '../auth/utils/getApiErrorMessage.ts';
import { CreateOrganizationModal } from './components/CreateOrganizationModal.tsx';
import { JoinOrganizationModal } from './components/JoinOrganizationModal.tsx';
import { ManageOrganizationModal } from './components/ManageOrganizationModal.tsx';
import './ProfilePage.css';

export interface ProfilePageProps {
  initialTab?: 'datos' | 'organizaciones';
  onNavigate?: (route: string) => void;
}

export const ProfilePage: FC<ProfilePageProps> = ({
  initialTab = 'datos',
  onNavigate,
}) => {
  const { user: authUser, refreshUser } = useAuth();

  // Active Tab state (synced with URL search params if present)
  const [activeTab, setActiveTab] = useState<'datos' | 'organizaciones'>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get('tab');
      if (tabParam === 'organizaciones' || tabParam === 'equipos') {
        return 'organizaciones';
      }
    }
    return initialTab;
  });

  // User Profile State
  const [userProfile, setUserProfile] = useState<UserDto | null>(null);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');

  // Password Update State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Organizations State
  const [organizations, setOrganizations] = useState<OrganizationItem[]>([]);
  const [isLoadingOrgs, setIsLoadingOrgs] = useState(false);

  // Modals state
  const [isCreateOrgOpen, setIsCreateOrgOpen] = useState(false);
  const [isJoinOrgOpen, setIsJoinOrgOpen] = useState(false);
  const [selectedOrgForManage, setSelectedOrgForManage] =
    useState<OrganizationItem | null>(null);

  // Status & Feedback
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [feedbackSuccess, setFeedbackSuccess] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [copiedOrgId, setCopiedOrgId] = useState<string | null>(null);

  // Hydrate fresh user profile from backend
  const loadProfile = useCallback(async () => {
    try {
      const freshUser = await usersApi.getProfile();
      setUserProfile(freshUser);
      setFullName(freshUser.fullName || '');
      setPhone(freshUser.phone || '');
      setAvatarUrl(freshUser.avatarUrl || '');
    } catch {
      // Fallback to authUser if request fails
      if (authUser) {
        setUserProfile(authUser as unknown as UserDto);
        setFullName(authUser.fullName || '');
        setPhone(authUser.phone || '');
        setAvatarUrl(authUser.avatarUrl || '');
      }
    }
  }, [authUser]);

  // Load organizations
  const loadOrganizations = useCallback(async () => {
    setIsLoadingOrgs(true);
    try {
      const data = await organizationsApi.getMyOrganizations();
      setOrganizations(data);
    } catch {
      // ignore
    } finally {
      setIsLoadingOrgs(false);
    }
  }, []);

  useEffect(() => {
    void loadProfile();
    void loadOrganizations();
  }, [loadProfile, loadOrganizations]);

  // Check if URL has join code (?codigo=BROTAR-123)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const codeParam = params.get('codigo');
      if (codeParam) {
        setActiveTab('organizaciones');
        setIsJoinOrgOpen(true);
      }
    }
  }, []);

  // Handle Save Personal Profile
  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setFeedbackSuccess(null);
    setFeedbackError(null);

    if (!fullName.trim()) {
      setFeedbackError('El nombre completo no puede estar vacío');
      return;
    }

    if (newPassword && newPassword.length < 6) {
      setFeedbackError('La nueva contraseña debe tener al menos 6 caracteres');
      return;
    }

    if (newPassword && newPassword !== confirmPassword) {
      setFeedbackError('Las nuevas contraseñas no coinciden');
      return;
    }

    if (newPassword && !currentPassword) {
      setFeedbackError('Debes ingresar tu contraseña actual para establecer una nueva');
      return;
    }

    setIsSavingProfile(true);

    try {
      const updated = await usersApi.updateProfile({
        fullName: fullName.trim(),
        phone: phone.trim() || null,
        avatarUrl: avatarUrl.trim() || null,
        currentPassword: currentPassword || undefined,
        newPassword: newPassword || undefined,
      });

      setUserProfile(updated);
      await refreshUser();
      setFeedbackSuccess('Tu perfil ha sido actualizado correctamente');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');

      setTimeout(() => setFeedbackSuccess(null), 4000);
    } catch (err) {
      setFeedbackError(getApiErrorMessage(err, 'Error al actualizar el perfil'));
    } finally {
      setIsSavingProfile(false);
    }
  };

  // Copy Organization Code helper
  const handleCopyCode = async (orgId: string, code: string) => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(code);
        setCopiedOrgId(orgId);
        setTimeout(() => setCopiedOrgId(null), 2000);
      }
    } catch {
      // ignore
    }
  };

  // Organization callbacks
  const handleOrgCreated = (newOrg: OrganizationItem) => {
    setOrganizations((prev) => [newOrg, ...prev]);
    setSelectedOrgForManage(newOrg);
  };

  const handleOrgJoined = (joinedOrg: OrganizationItem) => {
    setOrganizations((prev) => {
      const exists = prev.some((o) => o.id === joinedOrg.id);
      if (exists) {
        return prev.map((o) => (o.id === joinedOrg.id ? joinedOrg : o));
      }
      return [joinedOrg, ...prev];
    });
  };

  const handleOrgUpdated = (updatedOrg: OrganizationItem) => {
    setOrganizations((prev) =>
      prev.map((o) => (o.id === updatedOrg.id ? updatedOrg : o)),
    );
    setSelectedOrgForManage(updatedOrg);
  };

  const handleOrgLeftOrDeleted = (orgId: string) => {
    setOrganizations((prev) => prev.filter((o) => o.id !== orgId));
    setSelectedOrgForManage(null);
  };

  const currentRole = userProfile?.role || authUser?.role || 'sponsor';
  const kycStatus = userProfile?.kycStatus || authUser?.kycStatus || 'pending';

  const userInitials = (userProfile?.fullName || authUser?.fullName || 'Usuario')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('') || 'U';

  return (
    <div className="brotar-profile-page">
      {/* Header Profile Hero Card */}
      <section className="brotar-profile-header-card">
        <div className="brotar-profile-banner">
          <div className="brotar-profile-banner-pattern" />
        </div>

        <div className="brotar-profile-header-body">
          <div className="brotar-profile-identity-row">
            <div className="brotar-profile-user-main">
              <div className="brotar-profile-avatar-wrap">
                {userProfile?.avatarUrl ? (
                  <img
                    src={userProfile.avatarUrl}
                    alt={userProfile.fullName}
                    className="brotar-profile-avatar-img"
                  />
                ) : (
                  <span className="brotar-profile-avatar-placeholder">
                    {userInitials}
                  </span>
                )}
              </div>

              <div className="brotar-profile-info">
                <h1 className="brotar-profile-name">
                  {userProfile?.fullName || authUser?.fullName || 'Mi Perfil'}
                </h1>
                <p className="brotar-profile-email">
                  {userProfile?.email || authUser?.email || ''}
                </p>

                <div className="brotar-profile-badges">
                  {/* System Role Badge */}
                  <span className={`brotar-badge brotar-badge-role-${currentRole}`}>
                    {currentRole === 'creator'
                      ? 'Creador Verde'
                      : currentRole === 'admin'
                        ? 'Administrador'
                        : 'Patrocinador Verde'}
                  </span>

                  {/* KYC Verification Status Badge */}
                  {kycStatus === 'verified' && (
                    <span className="brotar-kyc-badge brotar-kyc-verified">
                      <ShieldCheck size={14} />
                      <span>Identidad Verificada</span>
                    </span>
                  )}

                  {kycStatus === 'pending' && (
                    <span className="brotar-kyc-badge brotar-kyc-pending">
                      <Clock size={14} />
                      <span>Verificación en Revisión</span>
                    </span>
                  )}

                  {kycStatus === 'requires_documentation' && (
                    <span className="brotar-kyc-badge brotar-kyc-pending">
                      <AlertTriangle size={14} />
                      <span>Doc. Adicional Requerida</span>
                    </span>
                  )}

                  {kycStatus === 'rejected' && (
                    <span className="brotar-kyc-badge brotar-kyc-rejected">
                      <ShieldAlert size={14} />
                      <span>Verificación Rechazada</span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Verification CTA button if creator is unverified */}
            {currentRole === 'creator' && kycStatus !== 'verified' && onNavigate && (
              <button
                type="button"
                className="brotar-kyc-action-btn"
                onClick={() => onNavigate('creator-verification')}
              >
                <Shield size={16} />
                <span>
                  {kycStatus === 'pending'
                    ? 'Ver Estado KYC'
                    : 'Completar Verificación'}
                </span>
              </button>
            )}
          </div>

          {/* Impact & Activity Quick Metrics */}
          <div className="brotar-profile-metrics">
            <div className="brotar-profile-metric-card">
              <div className="brotar-profile-metric-icon">
                <Building2 size={18} />
              </div>
              <div className="brotar-profile-metric-info">
                <span className="brotar-profile-metric-val">
                  {organizations.length}
                </span>
                <span className="brotar-profile-metric-label">
                  Equipos / Organizaciones
                </span>
              </div>
            </div>

            <div className="brotar-profile-metric-card">
              <div className="brotar-profile-metric-icon">
                <Sprout size={18} />
              </div>
              <div className="brotar-profile-metric-info">
                <span className="brotar-profile-metric-val">
                  {kycStatus === 'verified' ? 'Nivel 1' : 'En proceso'}
                </span>
                <span className="brotar-profile-metric-label">
                  Nivel de Confianza
                </span>
              </div>
            </div>

            <div className="brotar-profile-metric-card">
              <div className="brotar-profile-metric-icon">
                <FolderKanban size={18} />
              </div>
              <div className="brotar-profile-metric-info">
                <span className="brotar-profile-metric-val">Activo</span>
                <span className="brotar-profile-metric-label">
                  Estado de Cuenta
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Tabs Navigation */}
      <div className="brotar-profile-tabs-nav">
        <button
          type="button"
          className={`brotar-profile-tab-btn ${activeTab === 'datos' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('datos')}
        >
          <UserIcon size={18} />
          <span>Datos Personales y Seguridad</span>
        </button>

        <button
          type="button"
          className={`brotar-profile-tab-btn ${activeTab === 'organizaciones' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('organizaciones')}
        >
          <Building2 size={18} />
          <span>Mis Equipos / Organizaciones</span>
          <span className="brotar-tab-counter">{organizations.length}</span>
        </button>
      </div>

      {/* Tab 1: Personal Data & Security */}
      {activeTab === 'datos' && (
        <form onSubmit={handleSaveProfile} className="brotar-profile-form-grid">
          {feedbackSuccess && (
            <div className="brotar-feedback-toast is-success">
              <Check size={18} />
              <span>{feedbackSuccess}</span>
            </div>
          )}

          {feedbackError && (
            <div className="brotar-feedback-toast is-error">
              <AlertTriangle size={18} />
              <span>{feedbackError}</span>
            </div>
          )}

          {/* Personal Information Section */}
          <div className="brotar-profile-section-card">
            <header className="brotar-profile-section-header">
              <UserIcon size={20} className="brotar-profile-section-icon" />
              <h2 className="brotar-profile-section-title">
                Información Personal
              </h2>
            </header>

            <div className="brotar-form-row">
              <div className="brotar-profile-form-group">
                <label htmlFor="userFullName" className="brotar-profile-label">
                  Nombre Completo *
                </label>
                <input
                  id="userFullName"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="brotar-profile-input"
                  placeholder="Tu nombre completo"
                  required
                />
              </div>

              <div className="brotar-profile-form-group">
                <label htmlFor="userEmail" className="brotar-profile-label">
                  Correo Electrónico (Registrado)
                </label>
                <input
                  id="userEmail"
                  type="email"
                  value={userProfile?.email || authUser?.email || ''}
                  className="brotar-profile-input"
                  disabled
                  title="El correo principal no puede modificarse por seguridad"
                />
                <span className="brotar-profile-help">
                  Identificador de cuenta seguro.
                </span>
              </div>
            </div>

            <div className="brotar-form-row">
              <div className="brotar-profile-form-group">
                <label htmlFor="userPhone" className="brotar-profile-label">
                  Teléfono / WhatsApp de Contacto
                </label>
                <input
                  id="userPhone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="brotar-profile-input"
                  placeholder="+591 70000000"
                />
              </div>

              <div className="brotar-profile-form-group">
                <label htmlFor="userAvatar" className="brotar-profile-label">
                  URL de Imagen de Perfil (Avatar)
                </label>
                <input
                  id="userAvatar"
                  type="url"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  className="brotar-profile-input"
                  placeholder="https://images.unsplash.com/..."
                />
              </div>
            </div>

            {/* Privacy Callout Banner */}
            <div className="brotar-privacy-callout">
              <Shield size={20} className="brotar-privacy-icon" />
              <div className="brotar-privacy-text">
                <h5>Privacidad y Protección de Identidad</h5>
                <p>
                  Tus documentos de verificación de identidad (KYC) están resguardados bajo
                  estrictos estándares de cifrado y nunca se exhiben públicamente.
                </p>
              </div>
            </div>
          </div>

          {/* Password & Security Section */}
          <div className="brotar-profile-section-card">
            <header className="brotar-profile-section-header">
              <Lock size={20} className="brotar-profile-section-icon" />
              <h2 className="brotar-profile-section-title">
                Cambiar Contraseña (Opcional)
              </h2>
            </header>

            <div className="brotar-form-row">
              <div className="brotar-profile-form-group">
                <label
                  htmlFor="currentPassword"
                  className="brotar-profile-label"
                >
                  Contraseña Actual
                </label>
                <input
                  id="currentPassword"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="brotar-profile-input"
                  placeholder="••••••••"
                />
              </div>

              <div className="brotar-profile-form-group">
                <label htmlFor="newPassword" className="brotar-profile-label">
                  Nueva Contraseña
                </label>
                <input
                  id="newPassword"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="brotar-profile-input"
                  placeholder="Mínimo 6 caracteres"
                />
              </div>
            </div>

            <div className="brotar-form-row">
              <div className="brotar-profile-form-group">
                <label
                  htmlFor="confirmPassword"
                  className="brotar-profile-label"
                >
                  Confirmar Nueva Contraseña
                </label>
                <input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="brotar-profile-input"
                  placeholder="Repite la nueva contraseña"
                />
              </div>
            </div>
          </div>

          {/* Form Submit Button */}
          <div className="brotar-profile-form-actions">
            <button
              type="submit"
              className="brotar-save-btn"
              disabled={isSavingProfile}
            >
              {isSavingProfile ? (
                <>
                  <Loader2 size={18} className="brotar-spin" />
                  <span>Guardando cambios…</span>
                </>
              ) : (
                <>
                  <Check size={18} />
                  <span>Guardar Cambios</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* Tab 2: Organizations & Teams */}
      {activeTab === 'organizaciones' && (
        <div className="brotar-teams-section">
          {/* Action Header Bar */}
          <div className="brotar-teams-action-bar">
            <div className="brotar-teams-action-intro">
              <h4>Gestión de Equipos y Organizaciones</h4>
              <p>
                Crea equipos para co-gestionar campañas ecológicas o únete a una
                organización existente con un código.
              </p>
            </div>

            <div className="brotar-teams-btns">
              <button
                type="button"
                className="brotar-btn-join-team"
                onClick={() => setIsJoinOrgOpen(true)}
              >
                <KeyRound size={16} />
                <span>Unirse con Código</span>
              </button>

              <button
                type="button"
                className="brotar-btn-create-team"
                onClick={() => setIsCreateOrgOpen(true)}
              >
                <Plus size={16} />
                <span>Crear Organización</span>
              </button>
            </div>
          </div>

          {/* Organizations Grid or Empty State */}
          {isLoadingOrgs ? (
            <div style={{ textAlign: 'center', padding: '40px 0' }}>
              <Loader2 size={28} className="brotar-spin" color="#0e4b34" />
              <p style={{ marginTop: '8px', color: '#5a6b62' }}>
                Cargando organizaciones…
              </p>
            </div>
          ) : organizations.length > 0 ? (
            <div className="brotar-teams-grid">
              {organizations.map((org) => {
                const isOwner = org.myRole === 'owner';
                const isAdmin = org.myRole === 'admin';

                return (
                  <div key={org.id} className="brotar-team-card">
                    <div>
                      <div className="brotar-team-card-header">
                        <div className="brotar-team-card-icon">
                          <Building2 size={22} />
                        </div>
                        <div className="brotar-team-card-main">
                          <div className="brotar-team-card-title-row">
                            <h3 className="brotar-team-name" title={org.legalName}>
                              {org.legalName}
                            </h3>
                            <span
                              className={`brotar-team-role-pill role-${org.myRole || 'member'}`}
                            >
                              {isOwner
                                ? 'Fundador'
                                : isAdmin
                                  ? 'Admin'
                                  : org.myRole === 'creator'
                                    ? 'Co-creador'
                                    : 'Miembro'}
                            </span>
                          </div>
                          <p className="brotar-team-meta-line">
                            {org.taxId} {org.address ? `• ${org.address}` : ''}
                          </p>
                        </div>
                      </div>

                      {/* Invite Code Quick Box */}
                      <div className="brotar-team-code-row" style={{ marginTop: '14px' }}>
                        <span className="brotar-team-code-label">
                          Código de Equipo
                        </span>
                        <button
                          type="button"
                          className="brotar-team-code-copy-btn"
                          onClick={() =>
                            handleCopyCode(org.id, org.inviteCode)
                          }
                          title="Copiar código de invitación"
                        >
                          <span>{org.inviteCode}</span>
                          {copiedOrgId === org.id ? (
                            <Check size={14} color="#17913f" />
                          ) : (
                            <Copy size={14} />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Card Footer */}
                    <div className="brotar-team-card-footer">
                      <div className="brotar-team-members-avatars">
                        {org.members.slice(0, 3).map((m) => (
                          <div
                            key={m.userId}
                            className="brotar-team-avatar-mini"
                            title={m.fullName}
                          >
                            {m.avatarUrl ? (
                              <img src={m.avatarUrl} alt={m.fullName} />
                            ) : (
                              <span>{m.fullName.charAt(0).toUpperCase()}</span>
                            )}
                          </div>
                        ))}
                        <span className="brotar-team-member-count">
                          {org.members.length} {org.members.length === 1 ? 'miembro' : 'miembros'}
                        </span>
                      </div>

                      <button
                        type="button"
                        className="brotar-team-manage-btn"
                        onClick={() => setSelectedOrgForManage(org)}
                      >
                        <Settings2 size={15} />
                        <span>Gestionar</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="brotar-teams-empty">
              <div className="brotar-teams-empty-icon">
                <Users size={32} />
              </div>
              <h3 className="brotar-teams-empty-title">
                Aún no perteneces a ningún equipo
              </h3>
              <p className="brotar-teams-empty-desc">
                Crea una organización para invitar colaboradores y co-gestionar tus proyectos de crowdfunding verde, o únete al equipo de un creador mediante un código de invitación.
              </p>
              <div className="brotar-teams-empty-actions">
                <button
                  type="button"
                  className="brotar-btn-join-team"
                  onClick={() => setIsJoinOrgOpen(true)}
                >
                  <KeyRound size={16} />
                  <span>Ingresar un Código</span>
                </button>
                <button
                  type="button"
                  className="brotar-btn-create-team"
                  onClick={() => setIsCreateOrgOpen(true)}
                >
                  <Plus size={16} />
                  <span>Crear mi Organización</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      <CreateOrganizationModal
        isOpen={isCreateOrgOpen}
        onClose={() => setIsCreateOrgOpen(false)}
        onSuccess={handleOrgCreated}
      />

      <JoinOrganizationModal
        isOpen={isJoinOrgOpen}
        onClose={() => setIsJoinOrgOpen(false)}
        onSuccess={handleOrgJoined}
      />

      {selectedOrgForManage && (
        <ManageOrganizationModal
          organization={selectedOrgForManage}
          currentUserId={userProfile?.id || authUser?.id || ''}
          isOpen={Boolean(selectedOrgForManage)}
          onClose={() => setSelectedOrgForManage(null)}
          onUpdate={handleOrgUpdated}
          onLeaveOrDelete={handleOrgLeftOrDeleted}
        />
      )}
    </div>
  );
};
