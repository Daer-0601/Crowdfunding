import type { FC, ChangeEvent } from 'react';
import { useState, useEffect } from 'react';
import { FileCheck2 } from 'lucide-react';
import './DocumentInput.css';

export interface DepartmentOption {
  code: string;
  name: string;
}

export const BOLIVIAN_DEPARTMENTS: DepartmentOption[] = [
  { code: 'LP', name: 'La Paz (LP)' },
  { code: 'CB', name: 'Cochabamba (CB)' },
  { code: 'SC', name: 'Santa Cruz (SC)' },
  { code: 'OR', name: 'Oruro (OR)' },
  { code: 'PT', name: 'Potosí (PT)' },
  { code: 'TJ', name: 'Tarija (TJ)' },
  { code: 'CH', name: 'Chuquisaca (CH)' },
  { code: 'BN', name: 'Beni (BN)' },
  { code: 'PA', name: 'Pando (PA)' },
];

export const FOREIGN_PREFIXES = [
  { code: 'EXT', label: 'Extranjero (EXT)' },
  { code: 'PAS-ARG', label: 'Pasaporte Argentina' },
  { code: 'PAS-PER', label: 'Pasaporte Perú' },
  { code: 'PAS-BRA', label: 'Pasaporte Brasil' },
  { code: 'PAS-CHI', label: 'Pasaporte Chile' },
  { code: 'PAS-ESP', label: 'Pasaporte España' },
  { code: 'PAS-USA', label: 'Pasaporte EE.UU.' },
  { code: 'EXT-OTRO', label: 'Otro Documento Extranjero' },
];

export interface DocumentInputProps {
  documentType: string;
  onDocumentTypeChange: (type: string) => void;
  documentId: string;
  onDocumentIdChange: (fullDocumentId: string) => void;
  label?: string;
  required?: boolean;
}

export const DocumentInput: FC<DocumentInputProps> = ({
  documentType,
  onDocumentTypeChange,
  documentId,
  onDocumentIdChange,
  label = 'Documento de Identificación',
  required = false,
}) => {
  const [docNumber, setDocNumber] = useState<string>('');
  const [ciExtension, setCiExtension] = useState<string>('LP');
  const [foreignPrefix, setForeignPrefix] = useState<string>('EXT');

  // Sync internal state when incoming documentId changes from outside
  useEffect(() => {
    if (!documentId) {
      setDocNumber('');
      return;
    }

    if (documentType === 'CI') {
      const parts = documentId.replace(/^CI\s*/i, '').trim().split(/\s+/);
      if (parts.length >= 2) {
        const lastPart = parts[parts.length - 1].toUpperCase();
        if (BOLIVIAN_DEPARTMENTS.some((d) => d.code === lastPart)) {
          setCiExtension(lastPart);
          setDocNumber(parts.slice(0, -1).join(' '));
          return;
        }
      }
      setDocNumber(documentId.replace(/^CI\s*/i, '').trim());
    } else if (documentType === 'NIT') {
      setDocNumber(documentId.replace(/^NIT\s*/i, '').trim());
    } else if (documentType === 'PASSPORT') {
      const matched = FOREIGN_PREFIXES.find((p) => documentId.startsWith(p.code));
      if (matched) {
        setForeignPrefix(matched.code);
        setDocNumber(documentId.slice(matched.code.length).trim());
      } else {
        setDocNumber(documentId.trim());
      }
    }
  }, [documentId, documentType]);

  const updateOutput = (type: string, number: string, ext: string, fPrefix: string) => {
    const cleanNum = number.trim();
    if (!cleanNum) {
      onDocumentIdChange('');
      return;
    }

    if (type === 'CI') {
      onDocumentIdChange(`CI ${cleanNum} ${ext}`);
    } else if (type === 'NIT') {
      onDocumentIdChange(`NIT ${cleanNum}`);
    } else if (type === 'PASSPORT') {
      onDocumentIdChange(`${fPrefix} ${cleanNum}`);
    }
  };

  const handleTypeChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const newType = e.target.value;
    onDocumentTypeChange(newType);
    updateOutput(newType, docNumber, ciExtension, foreignPrefix);
  };

  const handleNumberChange = (e: ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setDocNumber(val);
    updateOutput(documentType, val, ciExtension, foreignPrefix);
  };

  const handleCiExtensionChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const ext = e.target.value;
    setCiExtension(ext);
    updateOutput(documentType, docNumber, ext, foreignPrefix);
  };

  const handleForeignPrefixChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const pref = e.target.value;
    setForeignPrefix(pref);
    updateOutput(documentType, docNumber, ciExtension, pref);
  };

  return (
    <div className="brotar-document-input-wrapper">
      <label className="document-input-label">
        <FileCheck2 size={14} />
        <span>{label}</span>
        {required && <span className="req">*</span>}
      </label>

      <div className="document-input-fields-grid">
        {/* Document Type Selector */}
        <div className="doc-type-column">
          <select
            className="doc-select-input"
            value={documentType}
            onChange={handleTypeChange}
            aria-label="Tipo de documento"
          >
            <option value="CI">Cédula de Identidad (CI)</option>
            <option value="NIT">NIT (Empresa / ONG)</option>
            <option value="PASSPORT">Extranjero / Pasaporte</option>
          </select>
        </div>

        {/* Input + Extension Combo */}
        <div className="doc-number-column">
          <div className="doc-number-combo">
            {documentType === 'PASSPORT' && (
              <select
                className="doc-prefix-select"
                value={foreignPrefix}
                onChange={handleForeignPrefixChange}
                aria-label="Prefijo de documento extranjero"
              >
                {FOREIGN_PREFIXES.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.code}
                  </option>
                ))}
              </select>
            )}

            <input
              type="text"
              className="doc-text-input"
              placeholder={
                documentType === 'NIT'
                  ? 'Ej. 1029384756'
                  : documentType === 'PASSPORT'
                  ? 'Número de Pasaporte'
                  : 'Ej. 14780462'
              }
              value={docNumber}
              onChange={handleNumberChange}
              required={required}
            />

            {documentType === 'CI' && (
              <select
                className="doc-ext-select"
                value={ciExtension}
                onChange={handleCiExtensionChange}
                aria-label="Departamento de expedición CI"
                title="Departamento de expedición"
              >
                {BOLIVIAN_DEPARTMENTS.map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.code}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
