import type { FC } from 'react';
import { X, FileText } from 'lucide-react';
import { Button } from '../../../shared/components/Button.tsx';
import type { KycRowItem } from '../types/admin.types.ts';
import type { KycStatusType } from '../../../shared/api/usersApi.ts';
import { KycStatusBadge } from './KycStatusBadge.tsx';

export interface KycDetailModalProps {
  isOpen: boolean;
  item: KycRowItem | null;
  onClose: () => void;
  onUpdateStatus: (id: string, status: KycStatusType) => void;
}

export const KycDetailModal: FC<KycDetailModalProps> = ({
  isOpen,
  item,
  onClose,
  onUpdateStatus,
}) => {
  if (!isOpen || !item) return null;

  return (
    <div className="kyc-modal-overlay" onClick={onClose}>
      <div className="kyc-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="kyc-modal-header">
          <div>
            <h2>Auditoría de Identidad</h2>
            <p className="kyc-modal-sub">Expediente de verificación para validación de campañas</p>
          </div>
          <button type="button" className="kyc-modal-close-btn" onClick={onClose} title="Cerrar modal">
            <X size={20} />
          </button>
        </div>

        <div className="kyc-modal-body">
          <div className="kyc-info-grid">
            <div className="kyc-info-block">
              <span className="info-label">Nombre Completo / Entidad</span>
              <span className="info-value">{item.name}</span>
            </div>
            <div className="kyc-info-block">
              <span className="info-label">Documento de Identidad</span>
              <span className="info-value">{item.ciDocument}</span>
            </div>
            <div className="kyc-info-block">
              <span className="info-label">Correo Electrónico</span>
              <span className="info-value">{item.email}</span>
            </div>
            <div className="kyc-info-block">
              <span className="info-label">Teléfono / Contacto</span>
              <span className="info-value">{item.phone || 'No registrado'}</span>
            </div>
            <div className="kyc-info-block">
              <span className="info-label">Fecha de Envío</span>
              <span className="info-value">{item.submissionDate}</span>
            </div>
            <div className="kyc-info-block">
              <span className="info-label">Estado Actual</span>
              <KycStatusBadge status={item.status} />
            </div>
          </div>

          <div className="kyc-docs-section">
            <h4>Documentación Digital Presentada</h4>
            <div className="docs-preview-list">
              <div className="doc-item">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <FileText size={16} className="text-emerald" />
                  <span>Cédula de Identidad Anverso y Reverso.pdf</span>
                </span>
                <span className="doc-tag">Válido</span>
              </div>
              <div className="doc-item">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <FileText size={16} className="text-emerald" />
                  <span>Certificado de Residencia / NIT Bolivia.pdf</span>
                </span>
                <span className="doc-tag">Válido</span>
              </div>
            </div>
          </div>
        </div>

        <div className="kyc-modal-footer">
          <div className="status-actions">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onUpdateStatus(item.id, 'requires_documentation')}
            >
              Requiere Documentación
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onUpdateStatus(item.id, 'rejected')}
            >
              Rechazar
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => onUpdateStatus(item.id, 'verified')}
            >
              Aprobar y Verificar
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
