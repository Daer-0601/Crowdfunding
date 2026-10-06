import type { FC } from 'react';
import { useState } from 'react';
import {
  X,
  Building2,
  Copy,
  Check,
  Users,
  Trash2,
  LogOut,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import {
  organizationsApi,
  type OrganizationItem,
  type OrganizationMember,
} from '../../../shared/api/organizationsApi.ts';
import { getApiErrorMessage } from '../../auth/utils/getApiErrorMessage.ts';
import { useToast } from '../../../shared/context/ToastContext.tsx';
import './ManageOrganizationModal.css';

interface ManageOrganizationModalProps {
  organization: OrganizationItem;
  currentUserId: string;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: (updated: OrganizationItem) => void;
  onLeaveOrDelete: (orgId: string) => void;
}

export const ManageOrganizationModal: FC<ManageOrganizationModalProps> = ({
  organization,
  currentUserId,
  isOpen,
  onClose,
  onUpdate,
  onLeaveOrDelete,
}) => {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [isLoadingAction, setIsLoadingAction] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();

  if (!isOpen) return null;

  const isOwnerOrAdmin =
    organization.myRole === 'owner' || organization.myRole === 'admin';

  const inviteLink = `${window.location.origin}/organizaciones/unirse?codigo=${organization.inviteCode}`;

  const handleCopyCode = async () => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(organization.inviteCode);
        setCopiedCode(true);
        toast.info(`Código ${organization.inviteCode} copiado al portapapeles.`, 'Código Copiado');
        setTimeout(() => setCopiedCode(false), 2000);
      }
    } catch {
      // ignore
    }
  };

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(inviteLink);
        setCopiedLink(true);
        toast.info('Enlace de invitación copiado al portapapeles.', 'Enlace Copiado');
        setTimeout(() => setCopiedLink(false), 2000);
      }
    } catch {
      // ignore
    }
  };

  const handleRoleChange = async (
    targetUserId: string,
    newRole: 'admin' | 'creator' | 'member' | 'collaborator',
  ) => {
    if (isLoadingAction) return;
    setIsLoadingAction(true);
    setError(null);
    try {
      const updated = await organizationsApi.updateMemberRole(
        organization.id,
        targetUserId,
        newRole,
      );
      toast.success('Rol del miembro actualizado correctamente.', 'Equipo Actualizado');
      onUpdate(updated);
    } catch (err) {
      const msg = getApiErrorMessage(err, 'No se pudo actualizar el rol');
      setError(msg);
      toast.error(msg, 'Error al actualizar');
    } finally {
      setIsLoadingAction(false);
    }
  };

  const handleRemoveMember = async (targetUserId: string) => {
    if (isLoadingAction) return;
    const isSelf = targetUserId === currentUserId;
    if (
      !window.confirm(
        isSelf
          ? '¿Estás seguro de que deseas salir de esta organización?'
          : '¿Estás seguro de remover a este miembro del equipo?',
      )
    ) {
      return;
    }

    setIsLoadingAction(true);
    setError(null);

    try {
      const updated = await organizationsApi.removeMember(
        organization.id,
        targetUserId,
      );
      if (isSelf) {
        toast.info(`Has salido de la organización "${organization.legalName}".`, 'Equipo Actualizado');
        onLeaveOrDelete(organization.id);
        onClose();
      } else {
        toast.success('Miembro removido de la organización.', 'Equipo Actualizado');
        onUpdate(updated);
      }
    } catch (err) {
      const msg = getApiErrorMessage(err, 'No se pudo remover al miembro');
      setError(msg);
      toast.error(msg, 'Error al remover');
    } finally {
      setIsLoadingAction(false);
    }
  };

  return (
    <div className="brotar-modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="brotar-modal-card brotar-manage-org-modal">
        <header className="brotar-modal-header">
          <div className="brotar-modal-title-wrap">
            <div className="brotar-modal-icon-badge">
              <Building2 size={22} />
            </div>
            <div>
              <h3 className="brotar-modal-title">{organization.legalName}</h3>
              <p className="brotar-modal-subtitle">
                {organization.taxId} {organization.address ? `• ${organization.address}` : ''}
              </p>
            </div>
          </div>
          <button type="button" className="brotar-modal-close" onClick={onClose}>
            <X size={20} />
          </button>
        </header>

        {error && (
          <div className="brotar-modal-error">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <div className="brotar-manage-org-body">
          {/* Invite Code & Link Box */}
          <div className="brotar-invite-box">
            <div className="brotar-invite-header">
              <h4 className="brotar-invite-title">Invitar miembros al equipo</h4>
              <span className="brotar-invite-badge">Código único</span>
            </div>

            <div className="brotar-invite-row">
              <div className="brotar-invite-code-pill">
                <span className="brotar-code-val">{organization.inviteCode}</span>
                <button
                  type="button"
                  className="brotar-copy-icon-btn"
                  onClick={handleCopyCode}
                  title="Copiar código"
                >
                  {copiedCode ? <Check size={16} color="#17913f" /> : <Copy size={16} />}
                </button>
              </div>

              <button
                type="button"
                className="brotar-copy-link-btn"
                onClick={handleCopyLink}
              >
                {copiedLink ? (
                  <>
                    <Check size={15} /> <span>¡Enlace copiado!</span>
                  </>
                ) : (
                  <>
                    <ExternalLink size={15} /> <span>Copiar enlace de invitación</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Team Members List */}
          <div className="brotar-members-section">
            <div className="brotar-members-header">
              <div className="brotar-members-title-wrap">
                <Users size={16} className="brotar-members-icon" />
                <h4 className="brotar-members-title">
                  Miembros ({organization.members.length})
                </h4>
              </div>
            </div>

            <div className="brotar-members-list">
              {organization.members.map((member: OrganizationMember) => {
                const isMe = member.userId === currentUserId;

                return (
                  <div key={member.userId} className="brotar-member-row">
                    <div className="brotar-member-avatar">
                      {member.avatarUrl ? (
                        <img src={member.avatarUrl} alt={member.fullName} />
                      ) : (
                        <span>{member.fullName.charAt(0).toUpperCase()}</span>
                      )}
                    </div>

                    <div className="brotar-member-info">
                      <div className="brotar-member-name-row">
                        <span className="brotar-member-name">{member.fullName}</span>
                        {isMe && <span className="brotar-you-badge">Tú</span>}
                      </div>
                      <span className="brotar-member-email">{member.email}</span>
                    </div>

                    {/* Role Tag or Role Selector */}
                    <div className="brotar-member-actions">
                      {isOwnerOrAdmin && !isMe && member.roleInOrg !== 'owner' ? (
                        <select
                          value={member.roleInOrg}
                          onChange={(e) =>
                            handleRoleChange(
                              member.userId,
                              e.target.value as any,
                            )
                          }
                          disabled={isLoadingAction}
                          className="brotar-role-select"
                        >
                          <option value="admin">Administrador</option>
                          <option value="creator">Co-creador</option>
                          <option value="member">Miembro</option>
                          <option value="collaborator">Colaborador</option>
                        </select>
                      ) : (
                        <span className={`brotar-role-tag role-${member.roleInOrg}`}>
                          {member.roleInOrg === 'owner'
                            ? 'Fundador'
                            : member.roleInOrg === 'admin'
                              ? 'Admin'
                              : member.roleInOrg === 'creator'
                                ? 'Co-creador'
                                : 'Miembro'}
                        </span>
                      )}

                      {/* Remove / Leave Action */}
                      {(isOwnerOrAdmin || isMe) && (
                        <button
                          type="button"
                          className="brotar-member-remove-btn"
                          onClick={() => handleRemoveMember(member.userId)}
                          title={isMe ? 'Salir del equipo' : 'Remover del equipo'}
                          disabled={isLoadingAction}
                        >
                          {isMe ? <LogOut size={16} /> : <Trash2 size={16} />}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <footer className="brotar-modal-footer">
          <button type="button" className="brotar-btn-primary" onClick={onClose}>
            Listo
          </button>
        </footer>
      </div>
    </div>
  );
};
