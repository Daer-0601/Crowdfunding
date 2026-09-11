import type { FC, ChangeEvent, DragEvent } from 'react';
import { useState, useRef } from 'react';
import { UploadCloud, Image as ImageIcon, X, AlertCircle } from 'lucide-react';
import './ImageUploader.css';

export interface ImageUploaderProps {
  label?: string;
  value?: string;
  onChange: (dataUrl: string | undefined) => void;
  maxSizeMb?: number;
  className?: string;
}

export const ImageUploader: FC<ImageUploaderProps> = ({
  label = 'Foto de Perfil / Avatar',
  value,
  onChange,
  maxSizeMb = 5,
  className = '',
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = (file: File) => {
    setError(null);

    // Validate mime type
    if (!file.type.startsWith('image/')) {
      setError('Formato inválido. Solo se permiten imágenes (JPG, PNG, WebP).');
      return;
    }

    // Validate size
    if (file.size > maxSizeMb * 1024 * 1024) {
      setError(`La imagen excede el límite máximo de ${maxSizeMb}MB.`);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      onChange(result);
    };
    reader.onerror = () => {
      setError('Error al leer el archivo de imagen.');
    };
    reader.readAsDataURL(file);
  };

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleRemove = () => {
    onChange(undefined);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className={`brotar-image-uploader-wrapper ${className}`}>
      {label && (
        <label className="uploader-label">
          <ImageIcon size={15} />
          <span>{label}</span>
        </label>
      )}

      {value ? (
        <div className="uploader-preview-card">
          <img src={value} alt="Preview" className="uploader-preview-img" />
          <div className="uploader-preview-info">
            <span className="preview-filename">Imagen cargada correctamente</span>
            <span className="preview-sub">Solo imágenes JPG, PNG o WebP</span>
          </div>
          <button
            type="button"
            className="uploader-btn-remove"
            onClick={handleRemove}
            title="Eliminar imagen"
          >
            <X size={16} />
          </button>
        </div>
      ) : (
        <div
          className={`uploader-dropzone ${isDragging ? 'dragging' : ''}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png, image/jpeg, image/webp, image/gif"
            onChange={handleFileInputChange}
            style={{ display: 'none' }}
          />
          <div className="dropzone-content">
            <div className="dropzone-icon-box">
              <UploadCloud size={24} className="dropzone-icon" />
            </div>
            <div className="dropzone-text">
              <span className="dropzone-title">Haz clic para subir o arrastra una imagen</span>
              <span className="dropzone-hint">PNG, JPG o WebP (Máx. {maxSizeMb}MB)</span>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="uploader-error">
          <AlertCircle size={14} />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
};
