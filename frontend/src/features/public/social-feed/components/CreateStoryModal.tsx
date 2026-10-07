import type { FC, FormEvent, ChangeEvent } from 'react';
import { useState, useEffect, useRef } from 'react';
import {
  X,
  Camera,
  Globe,
  Lock,
  AlertCircle,
  Loader2,
  CheckCircle2,
  Sprout,
  FolderPlus,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { campaignsApi, type CampaignResponse } from '../../../../shared/api/campaignsApi.ts';
import { getApiErrorMessage } from '../../../auth/utils/getApiErrorMessage.ts';
import { useToast } from '../../../../shared/context/ToastContext.tsx';
import { compressImageToDataUrl } from '../../../../shared/utils/compressImage.ts';
import './CreateStoryModal.css';

export interface CreateStoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  onNavigate?: (route: string) => void;
}

export const CreateStoryModal: FC<CreateStoryModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  onNavigate,
}) => {
  const toast = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [campaigns, setCampaigns] = useState<CampaignResponse[]>([]);
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>('');
  const [isLoadingCampaigns, setIsLoadingCampaigns] = useState(false);

  // Form states
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [visibility, setVisibility] = useState<'public' | 'supporters_only'>('public');
  const [imageUrl, setImageUrl] = useState<string>('');
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch creator campaigns when modal opens
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    setIsLoadingCampaigns(true);
    setError(null);

    campaignsApi
      .getMine()
      .then((data) => {
        if (!isMounted) return;
        setCampaigns(data);
        const publishedOrActive = data.filter((c) => c.status === 'published');
        if (publishedOrActive.length > 0) {
          setSelectedCampaignId(publishedOrActive[0].id);
        } else if (data.length > 0) {
          setSelectedCampaignId(data[0].id);
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(getApiErrorMessage(err, 'No se pudieron cargar tus campañas'));
      })
      .finally(() => {
        if (isMounted) setIsLoadingCampaigns(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const publishedCampaigns = campaigns.filter((c) => c.status === 'published');
  const hasPublishedCampaigns = publishedCampaigns.length > 0;

  const handleImageFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Por favor selecciona una imagen válida (JPG, PNG o WebP).');
      return;
    }

    setIsUploadingImage(true);
    setError(null);

    try {
      // Compress image client side
      const compressedDataUrl = await compressImageToDataUrl(file, {
        maxDimension: 1200,
        quality: 0.85,
        outputMimeType: 'image/jpeg',
      });
      setImageUrl(compressedDataUrl);
    } catch {
      // Fallback direct upload if compression fails
      try {
        const directUrl = await campaignsApi.uploadCoverImage(file);
        setImageUrl(directUrl);
      } catch (err) {
        setError(getApiErrorMessage(err, 'No se pudo procesar la imagen'));
      }
    } finally {
      setIsUploadingImage(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedCampaignId) {
      setError('Por favor selecciona una campaña para la historia.');
      return;
    }
    if (!title.trim() || title.trim().length < 3) {
      setError('El título de la historia debe tener al menos 3 caracteres.');
      return;
    }
    if (!body.trim() || body.trim().length < 5) {
      setError('Por favor describe brevemente el avance o novedad.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await campaignsApi.createUpdate(selectedCampaignId, {
        title: title.trim(),
        body: body.trim(),
        visibility,
        imageUrl: imageUrl.trim() || null,
      });

      toast.success(
        '¡Tu historia ha sido publicada exitosamente en el Feed Social!',
        'Historia Publicada',
      );

      // Reset form
      setTitle('');
      setBody('');
      setImageUrl('');
      setVisibility('public');

      onSuccess();
      onClose();
    } catch (err) {
      const msg = getApiErrorMessage(err, 'No se pudo publicar la historia');
      setError(msg);
      toast.error(msg, 'Error al publicar');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="brotar-modal-overlay"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="brotar-story-creator-modal">
        {/* Modal Header */}
        <header className="brotar-story-creator-header">
          <div className="brotar-story-creator-title-wrap">
            <div className="brotar-story-creator-badge">
              <Sparkles size={20} />
            </div>
            <div>
              <h3 className="brotar-story-creator-title">Subir una Historia</h3>
              <p className="brotar-story-creator-subtitle">
                Comparte un avance fotográfico o novedad de tu proyecto con la comunidad.
              </p>
            </div>
          </div>
          <button
            type="button"
            className="brotar-story-creator-close"
            onClick={onClose}
            aria-label="Cerrar modal"
          >
            <X size={20} />
          </button>
        </header>

        {/* Loading State */}
        {isLoadingCampaigns ? (
          <div className="brotar-story-creator-loading">
            <Loader2 size={32} className="brotar-spin" color="#0e4b34" />
            <p>Cargando tus proyectos...</p>
          </div>
        ) : !hasPublishedCampaigns ? (
          /* Empty State: Creator has no published campaigns yet */
          <div className="brotar-story-creator-empty">
            <div className="brotar-story-empty-icon-wrap">
              <Sprout size={36} color="#17913f" />
            </div>
            <h4>Para publicar historias necesitas una campaña activa</h4>
            <p>
              Las historias conectan directamente con una campaña publicada para mostrar su progreso
              y captar patrocinadores verdes.
            </p>

            <div className="brotar-story-empty-actions">
              <button
                type="button"
                className="brotar-btn-primary"
                onClick={() => {
                  onClose();
                  onNavigate?.('creator-campaign-create');
                }}
              >
                <FolderPlus size={16} />
                <span>Crear Nueva Campaña</span>
              </button>

              <button
                type="button"
                className="brotar-btn-secondary"
                onClick={() => {
                  onClose();
                  onNavigate?.('creator-projects');
                }}
              >
                <span>Ver Mis Proyectos</span>
                <ArrowRight size={15} />
              </button>
            </div>
          </div>
        ) : (
          /* Main Story Creation Form */
          <form onSubmit={handleSubmit} className="brotar-story-creator-form">
            {error && (
              <div className="brotar-modal-error">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            {/* Campaign Selection */}
            <div className="brotar-form-group">
              <label htmlFor="storyCampaign" className="brotar-form-label">
                Proyecto Asociado *
              </label>
              <select
                id="storyCampaign"
                className="brotar-form-input brotar-select-input"
                value={selectedCampaignId}
                onChange={(e) => setSelectedCampaignId(e.target.value)}
                required
              >
                {publishedCampaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} ({c.category})
                  </option>
                ))}
              </select>
            </div>

            {/* Story Title */}
            <div className="brotar-form-group">
              <label htmlFor="storyTitle" className="brotar-form-label">
                Título del Avance / Historia *
              </label>
              <input
                id="storyTitle"
                type="text"
                className="brotar-form-input"
                placeholder="Ej. ¡Llegamos a la meta del primer hito de reforestación!"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={160}
                required
                autoFocus
              />
            </div>

            {/* Story Media / Photo Upload */}
            <div className="brotar-form-group">
              <label className="brotar-form-label">
                Fotografía o Evidencia de la Historia (Recomendado)
              </label>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png, image/jpeg, image/webp"
                onChange={handleImageFileChange}
                style={{ display: 'none' }}
                disabled={isUploadingImage}
              />

              {imageUrl ? (
                <div className="brotar-story-preview-wrap">
                  <img
                    src={imageUrl}
                    alt="Vista previa de historia"
                    className="brotar-story-preview-img"
                  />
                  <button
                    type="button"
                    className="brotar-story-preview-remove"
                    onClick={() => setImageUrl('')}
                    title="Eliminar foto"
                  >
                    <X size={15} />
                  </button>
                </div>
              ) : (
                <div
                  className="brotar-story-dropzone"
                  onClick={() => !isUploadingImage && fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      fileInputRef.current?.click();
                    }
                  }}
                >
                  {isUploadingImage ? (
                    <div className="brotar-story-upload-loading">
                      <Loader2 size={24} className="brotar-spin" color="#0e4b34" />
                      <span>Procesando imagen...</span>
                    </div>
                  ) : (
                    <>
                      <div className="brotar-story-upload-icon-box">
                        <Camera size={22} color="#17913f" />
                      </div>
                      <p className="brotar-story-upload-title">
                        Haz clic para subir una foto de tu historia
                      </p>
                      <span className="brotar-story-upload-subtitle">
                        JPG, PNG o WebP. Se optimizará automáticamente para historias.
                      </span>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Story Description / Body */}
            <div className="brotar-form-group">
              <label htmlFor="storyBody" className="brotar-form-label">
                Mensaje o Detalle del Avance *
              </label>
              <textarea
                id="storyBody"
                className="brotar-form-input brotar-textarea"
                rows={3}
                placeholder="Cuéntale a tu comunidad qué se logró hoy, qué materiales llegaron o cuál es el siguiente paso..."
                value={body}
                onChange={(e) => setBody(e.target.value)}
                required
              />
            </div>

            {/* Visibility Selector */}
            <div className="brotar-form-group">
              <label className="brotar-form-label">Visibilidad</label>
              <div className="brotar-visibility-row">
                <label
                  className={`brotar-visibility-card ${
                    visibility === 'public' ? 'is-selected' : ''
                  }`}
                >
                  <input
                    type="radio"
                    name="storyVisibility"
                    value="public"
                    checked={visibility === 'public'}
                    onChange={() => setVisibility('public')}
                  />
                  <div className="brotar-visibility-text">
                    <div className="brotar-visibility-head">
                      <Globe size={15} color="#17913f" />
                      <strong>Público</strong>
                    </div>
                    <span>Visible en el carrusel de Historias y en el Feed Social</span>
                  </div>
                </label>

                <label
                  className={`brotar-visibility-card ${
                    visibility === 'supporters_only' ? 'is-selected' : ''
                  }`}
                >
                  <input
                    type="radio"
                    name="storyVisibility"
                    value="supporters_only"
                    checked={visibility === 'supporters_only'}
                    onChange={() => setVisibility('supporters_only')}
                  />
                  <div className="brotar-visibility-text">
                    <div className="brotar-visibility-head">
                      <Lock size={15} color="#b45309" />
                      <strong>Solo Patrocinadores</strong>
                    </div>
                    <span>Exclusivo para personas que han aportado a esta campaña</span>
                  </div>
                </label>
              </div>
            </div>

            {/* Modal Footer */}
            <footer className="brotar-modal-footer">
              <button
                type="button"
                className="brotar-btn-secondary"
                onClick={onClose}
                disabled={isSubmitting}
              >
                Cancelar
              </button>

              <button
                type="submit"
                className="brotar-btn-primary"
                disabled={isSubmitting || isUploadingImage || !title.trim() || !body.trim()}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={16} className="brotar-spin" />
                    <span>Publicando historia...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={16} />
                    <span>Publicar Historia</span>
                  </>
                )}
              </button>
            </footer>
          </form>
        )}
      </div>
    </div>
  );
};
