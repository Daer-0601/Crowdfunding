import type { FC, FormEvent } from 'react';
import { useState } from 'react';
import { Mail, CheckCircle2, ArrowLeft } from 'lucide-react';
import '../AuthPages.css';
import { AuthArtSide } from '../components/AuthArtSide.tsx';
import { authApi } from '../../../shared/api/authApi.ts';
import { useToast } from '../../../shared/context/ToastContext.tsx';
import { validateEmail } from '../utils/validateAuthFields.ts';

export interface RecoverPasswordPageProps {
  onNavigate?: (route: string) => void;
  onBack?: () => void;
}

export const RecoverPasswordPage: FC<RecoverPasswordPageProps> = ({ onNavigate, onBack }) => {
  const [email, setEmail] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const toast = useToast();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const errorMsg = validateEmail(email);
    if (errorMsg) {
      setFieldError(errorMsg);
      return;
    }

    try {
      setIsSubmitting(true);
      await authApi.forgotPassword(email);
      setSubmitted(true);
      toast.success(
        'Si la cuenta está registrada, se ha enviado un correo con instrucciones para restablecer tu contraseña.',
        'Solicitud enviada',
      );
    } catch {
      // Por seguridad y para evitar filtraciones, mostramos el mismo mensaje
      setSubmitted(true);
      toast.info(
        'Si la cuenta está registrada, se ha enviado un correo con instrucciones para restablecer tu contraseña.',
        'Solicitud enviada',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="brotar-auth-split-layout">
      <AuthArtSide />

      <div className="brotar-auth-form-pane">
        <div className="brotar-auth-form-card">
          {onBack && (
            <button
              type="button"
              className="brotar-auth-back-btn"
              onClick={onBack}
              aria-label="Volver a la pantalla anterior"
            >
              <ArrowLeft size={16} />
              <span>Volver</span>
            </button>
          )}

          <div className="brotar-auth-head">
            <h1 className="brotar-auth-title">Recuperar contraseña</h1>
            <p className="brotar-auth-subtitle">
              Ingresa el correo electrónico asociado a tu cuenta para restablecer tu acceso.
            </p>
          </div>

          {submitted ? (
            <div className="brotar-recovery-success-box">
              <div className="brotar-recovery-success-icon">
                <CheckCircle2 size={32} />
              </div>
              <h3 className="brotar-recovery-success-title">Revisa tu bandeja de entrada</h3>
              <p className="brotar-recovery-success-text">
                Si existe una cuenta asociada a <strong>{email}</strong>, hemos enviado las instrucciones y una contraseña temporal para que puedas ingresar.
              </p>
              <button
                type="button"
                className="brotar-action-btn"
                onClick={() => onNavigate?.('login')}
              >
                Volver a Iniciar sesión
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="brotar-auth-form" noValidate>
              <div className={`brotar-field ${fieldError ? 'has-error' : ''}`}>
                <label htmlFor="recover-email" className="brotar-label">
                  Correo electrónico
                </label>
                <div className="brotar-input-wrapper">
                  <Mail size={17} className="brotar-input-icon" />
                  <input
                    id="recover-email"
                    type="email"
                    className="brotar-input brotar-input--with-icon"
                    placeholder="nombre@ejemplo.com"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (fieldError) setFieldError(validateEmail(e.target.value));
                    }}
                    onBlur={() => setFieldError(validateEmail(email))}
                    autoComplete="email"
                    disabled={isSubmitting}
                    aria-invalid={Boolean(fieldError)}
                  />
                </div>
                {fieldError && (
                  <span className="brotar-error-message">{fieldError}</span>
                )}
              </div>

              <button
                type="submit"
                className="brotar-action-btn"
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Enviando instrucciones…' : 'Enviar instrucciones'}
              </button>
            </form>
          )}

          <div className="brotar-auth-foot">
            ¿Recordaste tu contraseña?{' '}
            <button
              type="button"
              className="brotar-inline-link"
              onClick={() => onNavigate?.('login')}
            >
              Inicia sesión
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
