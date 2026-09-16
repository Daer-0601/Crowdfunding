import type { FC } from 'react';
import { useState } from 'react';
import {
  X,
  FileText,
  ShieldCheck,
  AlertTriangle,
  XCircle,
  Eye,
  Building2,
  Calendar,
  Mail,
  Phone,
  UserCheck,
} from 'lucide-react';
import { Button } from '../../../shared/components/Button.tsx';
import type { KycRowItem } from '../types/admin.types.ts';
import type { KycStatusType } from '../../../shared/api/usersApi.ts';
import { KycStatusBadge } from './KycStatusBadge.tsx';

export interface KycDetailModalProps {
  isOpen: boolean;
  item: KycRowItem | null;
  onClose: () => void;
  onUpdateStatus: (
    id: string,
    status: KycStatusType,
    notes?: string,
    reason?: string,
  ) => void;
}

export const KycDetailModal: FC<KycDetailModalProps> = ({
  isOpen,
  item,
  onClose,
  onUpdateStatus,
}) => {
  const [actionMode, setActionMode] = useState<'none' | 'requires_docs' | 'reject'>('none');
  const [notesInput, setNotesInput] = useState<string>('');
  const [rejectionReasonInput, setRejectionReasonInput] = useState<string>('');
  const [zoomImage, setZoomImage] = useState<{ url: string; title: string } | null>(null);

  if (!isOpen || !item) return null;

  const rawUser = item.rawUser;
  const frontUrl = rawUser?.documentFrontUrl;
  const backUrl = rawUser?.documentBackUrl;

  const handleApprove = () => {
    onUpdateStatus(item.id, 'verified');
  };

  const handleSendRequiresDocs = () => {
    if (!notesInput.trim()) return;
    onUpdateStatus(item.id, 'requires_documentation', notesInput.trim());
    setActionMode('none');
  };

  const handleSendRejection = () => {
    if (!rejectionReasonInput.trim()) return;
    onUpdateStatus(item.id, 'rejected', undefined, rejectionReasonInput.trim());
    setActionMode('none');
  };

  return (
    <>
      <div className="kyc-modal-overlay" onClick={onClose}>
        <div className="kyc-modal-card" style={{ maxWidth: '780px' }} onClick={(e) => e.stopPropagation()}>
          {/* Header */}
          <div className="kyc-modal-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  backgroundColor: '#ecfdf5',
                  color: '#044e42',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <ShieldCheck size={22} />
              </div>
              <div>
                <h2>Mesa de Auditoría de Identidad</h2>
                <p className="kyc-modal-sub">
                  Comparación minuciosa de datos vs documentos escaneados
                </p>
              </div>
            </div>
            <button type="button" className="kyc-modal-close-btn" onClick={onClose} title="Cerrar modal">
              <X size={20} />
            </button>
          </div>

          {/* Body */}
          <div className="kyc-modal-body">
            {/* Info Grid */}
            <div className="kyc-info-grid">
              <div className="kyc-info-block">
                <span className="info-label">
                  <UserCheck size={14} style={{ display: 'inline', marginRight: '4px' }} />
                  Nombre Completo / Titular
                </span>
                <span className="info-value">{item.name}</span>
              </div>

              <div className="kyc-info-block">
                <span className="info-label">
                  <FileText size={14} style={{ display: 'inline', marginRight: '4px' }} />
                  Documento / Cédula / NIT
                </span>
                <span className="info-value" style={{ color: '#044e42', fontWeight: 700 }}>
                  {item.ciDocument}
                </span>
              </div>

              {rawUser?.organizationName && (
                <div className="kyc-info-block">
                  <span className="info-label">
                    <Building2 size={14} style={{ display: 'inline', marginRight: '4px' }} />
                    Razón Social / Organización
                  </span>
                  <span className="info-value">{rawUser.organizationName}</span>
                </div>
              )}

              <div className="kyc-info-block">
                <span className="info-label">
                  <Mail size={14} style={{ display: 'inline', marginRight: '4px' }} />
                  Correo Electrónico
                </span>
                <span className="info-value">{item.email}</span>
              </div>

              <div className="kyc-info-block">
                <span className="info-label">
                  <Phone size={14} style={{ display: 'inline', marginRight: '4px' }} />
                  Teléfono de Contacto
                </span>
                <span className="info-value">{item.phone || rawUser?.phone || 'No registrado'}</span>
              </div>

              <div className="kyc-info-block">
                <span className="info-label">
                  <Calendar size={14} style={{ display: 'inline', marginRight: '4px' }} />
                  Fecha de Envío
                </span>
                <span className="info-value">{item.submissionDate}</span>
              </div>

              <div className="kyc-info-block">
                <span className="info-label">Estado de Verificación</span>
                <KycStatusBadge status={item.status} />
              </div>
            </div>

            {/* Previous Review Feedback */}
            {rawUser?.kycNotes && (
              <div style={{ backgroundColor: '#fff7ed', border: '1px solid #fed7aa', borderRadius: '10px', padding: '12px 16px', margin: '14px 0', color: '#9a3412', fontSize: '0.86rem' }}>
                <strong>Observaciones previas:</strong> {rawUser.kycNotes}
              </div>
            )}
            {rawUser?.kycRejectionReason && (
              <div style={{ backgroundColor: '#fff1f2', border: '1px solid #fecdd3', borderRadius: '10px', padding: '12px 16px', margin: '14px 0', color: '#be123c', fontSize: '0.86rem' }}>
                <strong>Motivo de rechazo previo:</strong> {rawUser.kycRejectionReason}
              </div>
            )}

            {/* Document Scans Preview Section */}
            <div className="kyc-docs-section" style={{ marginTop: '20px' }}>
              <h4 style={{ fontSize: '0.94rem', fontWeight: 700, color: '#0f172a', margin: '0 0 12px 0' }}>
                Documentos Digitales Presentados para Cotejo
              </h4>

              {frontUrl || backUrl ? (
                <div style={{ display: 'grid', gridTemplateColumns: frontUrl && backUrl ? 'repeat(2, 1fr)' : '1fr', gap: '16px' }}>
                  {frontUrl && (
                    <div
                      style={{
                        border: '1.5px solid #e2e8f0',
                        borderRadius: '12px',
                        overflow: 'hidden',
                        backgroundColor: '#f8fafc',
                        cursor: 'pointer',
                        transition: 'transform 0.18s ease',
                      }}
                      onClick={() => setZoomImage({ url: frontUrl, title: 'Anverso del Documento' })}
                    >
                      <div style={{ padding: '8px 12px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#f1f5f9' }}>
                        <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>
                          Anverso (Frontal)
                        </span>
                        <span style={{ fontSize: '0.74rem', color: '#044e42', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <Eye size={12} /> Ampliar
                        </span>
                      </div>
                      <img
                        src={frontUrl}
                        alt="Anverso del Documento"
                        style={{ width: '100%', height: '180px', objectFit: 'contain', backgroundColor: '#0f172a' }}
                      />
                    </div>
                  )}

                  {backUrl && (
                    <div
                      style={{
                        border: '1.5px solid #e2e8f0',
                        borderRadius: '12px',
                        overflow: 'hidden',
                        backgroundColor: '#f8fafc',
                        cursor: 'pointer',
                        transition: 'transform 0.18s ease',
                      }}
                      onClick={() => setZoomImage({ url: backUrl, title: 'Reverso del Documento' })}
                    >
                      <div style={{ padding: '8px 12px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#f1f5f9' }}>
                        <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>
                          Reverso (Posterior)
                        </span>
                        <span style={{ fontSize: '0.74rem', color: '#044e42', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <Eye size={12} /> Ampliar
                        </span>
                      </div>
                      <img
                        src={backUrl}
                        alt="Reverso del Documento"
                        style={{ width: '100%', height: '180px', objectFit: 'contain', backgroundColor: '#0f172a' }}
                      />
                    </div>
                  )}
                </div>
              ) : (
                <div className="docs-preview-list">
                  <div className="doc-item">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <FileText size={16} className="text-emerald" />
                      <span>Cédula de Identidad Anverso y Reverso (Documento pre-cargado en BD)</span>
                    </span>
                    <span className="doc-tag">Registrado</span>
                  </div>
                </div>
              )}
            </div>

            {/* Feedback Input when Requires Docs is clicked */}
            {actionMode === 'requires_docs' && (
              <div style={{ marginTop: '20px', padding: '16px', borderRadius: '12px', backgroundColor: '#fff7ed', border: '1.5px solid #fed7aa' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', color: '#ea580c', fontWeight: 700 }}>
                  <AlertTriangle size={18} />
                  <span>Especificar Documentos o Correcciones Requeridas</span>
                </div>
                <textarea
                  rows={3}
                  placeholder="Ej. La fotografía del anverso no es legible. Por favor adjunta una foto nítida de tu cédula de identidad."
                  value={notesInput}
                  onChange={(e) => setNotesInput(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #fdba74', fontSize: '0.88rem', boxSizing: 'border-box', fontFamily: 'inherit' }}
                />
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '10px' }}>
                  <Button variant="ghost" size="sm" onClick={() => setActionMode('none')}>
                    Cancelar
                  </Button>
                  <Button variant="primary" size="sm" onClick={handleSendRequiresDocs} disabled={!notesInput.trim()}>
                    Enviar Solicitud al Usuario
                  </Button>
                </div>
              </div>
            )}

            {/* Rejection Input when Reject is clicked */}
            {actionMode === 'reject' && (
              <div style={{ marginTop: '20px', padding: '16px', borderRadius: '12px', backgroundColor: '#fff1f2', border: '1.5px solid #fecdd3' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', color: '#e11d48', fontWeight: 700 }}>
                  <XCircle size={18} />
                  <span>Indicar Motivo de Rechazo</span>
                </div>
                <textarea
                  rows={3}
                  placeholder="Ej. El documento no coincide con el titular o se encuentra adulterado."
                  value={rejectionReasonInput}
                  onChange={(e) => setRejectionReasonInput(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #fda4af', fontSize: '0.88rem', boxSizing: 'border-box', fontFamily: 'inherit' }}
                />
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '10px' }}>
                  <Button variant="ghost" size="sm" onClick={() => setActionMode('none')}>
                    Cancelar
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleSendRejection} disabled={!rejectionReasonInput.trim()} style={{ color: '#e11d48', borderColor: '#fecdd3' }}>
                    Confirmar Rechazo
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          {actionMode === 'none' && (
            <div className="kyc-modal-footer">
              <div className="status-actions">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setActionMode('requires_docs')}
                >
                  <AlertTriangle size={14} style={{ display: 'inline', marginRight: '6px' }} />
                  Requiere Documentación
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setActionMode('reject')}
                  style={{ color: '#e11d48' }}
                >
                  <XCircle size={14} style={{ display: 'inline', marginRight: '6px' }} />
                  Rechazar
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleApprove}
                >
                  <ShieldCheck size={14} style={{ display: 'inline', marginRight: '6px' }} />
                  Aprobar y Verificar
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Lightbox / Zoom Modal */}
      {zoomImage && (
        <div
          className="kyc-modal-overlay"
          style={{ zIndex: 10000, backgroundColor: 'rgba(0, 0, 0, 0.85)' }}
          onClick={() => setZoomImage(null)}
        >
          <div
            style={{
              position: 'relative',
              maxWidth: '90vw',
              maxHeight: '90vh',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#ffffff', marginBottom: '12px' }}>
              <span style={{ fontWeight: 700, fontSize: '1.1rem' }}>{zoomImage.title}</span>
              <button
                type="button"
                onClick={() => setZoomImage(null)}
                style={{ background: 'none', border: 'none', color: '#ffffff', cursor: 'pointer' }}
              >
                <X size={24} />
              </button>
            </div>
            <img
              src={zoomImage.url}
              alt={zoomImage.title}
              style={{ maxWidth: '100%', maxHeight: '80vh', objectFit: 'contain', borderRadius: '12px', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)' }}
            />
          </div>
        </div>
      )}
    </>
  );
};
