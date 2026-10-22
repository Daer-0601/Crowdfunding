import type { FC, FormEvent } from 'react';
import { useState } from 'react';
import {
  Sprout,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  Trees,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import '../AuthPages.css';
import { useAuth } from '../context/useAuth.ts';
import { homeRouteForRole } from '../utils/roleHome.ts';
import type { UserRole } from '../../../shared/types/index.ts';
import { getApiErrorMessage } from '../utils/getApiErrorMessage.ts';
import { validateEmail, validateLoginPassword } from '../utils/validateAuthFields.ts';

export interface LoginPageProps {
  onNavigate?: (route: string) => void;
  onSuccess?: (route: string, role: UserRole) => void;
}

interface LoginFieldErrors {
  email?: string;
  password?: string;
}

export const LoginPage: FC<LoginPageProps> = ({ onNavigate, onSuccess }) => {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateField = (field: keyof LoginFieldErrors, value: string) => {
    const message =
      field === 'email' ? validateEmail(value) : validateLoginPassword(value);
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (message) {
        next[field] = message;
      } else {
        delete next[field];
      }
      return next;
    });
    return message;
  };

  const validateAll = (): boolean => {
    const emailError = validateEmail(email);
    const passwordError = validateLoginPassword(password);
    setFieldErrors({
      ...(emailError ? { email: emailError } : {}),
      ...(passwordError ? { password: passwordError } : {}),
    });
    return !emailError && !passwordError;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!validateAll()) {
      return;
    }

    setIsSubmitting(true);
    try {
      const user = await login({ email: email.trim(), password });
      const nextRoute = homeRouteForRole(user.role);
      onSuccess?.(nextRoute, user.role);
    } catch (err) {
      setFormError(getApiErrorMessage(err, 'No se pudo iniciar sesión'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="brotar-auth-layout-root">
      <div className="brotar-auth-card-wrapper">
        {/* =======================================================
            COLUMNA IZQUIERDA: HERO Y VALOR DE MARCA (BOTÁNICO / CLAUDE STYLE)
            ======================================================= */}
        <div className="brotar-auth-hero-pane">
          <div className="brotar-auth-hero-top">
            <div className="brotar-auth-hero-badge">
              <Sparkles size={14} />
              <span>Crowdfunding Regenerativo</span>
            </div>

            <h1 className="brotar-auth-hero-title">
              Impulsa el cambio que el <span>planeta necesita</span>.
            </h1>

            <p className="brotar-auth-hero-desc">
              Accede a tu panel para gestionar tus iniciativas verdes o seguir de cerca el impacto real y verificable de tus aportes.
            </p>

            <div className="brotar-auth-features-list">
              <div className="brotar-auth-feature-item">
                <div className="brotar-auth-feature-icon-box">
                  <ShieldCheck size={18} />
                </div>
                <div className="brotar-auth-feature-content">
                  <h4>Transparencia y Trazabilidad</h4>
                  <p>Cada aporte cuenta con reportes periódicos de avances y desembolsos verificados.</p>
                </div>
              </div>

              <div className="brotar-auth-feature-item">
                <div className="brotar-auth-feature-icon-box">
                  <Trees size={18} />
                </div>
                <div className="brotar-auth-feature-content">
                  <h4>Impacto Ecológico Medible</h4>
                  <p>Reforestación, energías limpias y conservación con métricas abiertas a la comunidad.</p>
                </div>
              </div>

              <div className="brotar-auth-feature-item">
                <div className="brotar-auth-feature-icon-box">
                  <CheckCircle2 size={18} />
                </div>
                <div className="brotar-auth-feature-content">
                  <h4>Ecosistema de Confianza</h4>
                  <p>Conecta directamente con creadores certificados y organizaciones ambientales.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="brotar-auth-hero-footer">
            <div className="brotar-auth-hero-stats-row">
              <div className="brotar-auth-stat-col">
                <strong>120+</strong>
                <span>Proyectos</span>
              </div>
              <div className="brotar-auth-stat-col">
                <strong>100%</strong>
                <span>Auditado</span>
              </div>
              <div className="brotar-auth-stat-col">
                <strong>+10k</strong>
                <span>Miembros</span>
              </div>
            </div>
          </div>
        </div>

        {/* =======================================================
            COLUMNA DERECHA: FORMULARIO INTERACTIVO SLEEK
            ======================================================= */}
        <div className="brotar-auth-form-pane">
          <div className="brotar-auth-form-header">
            <div className="brotar-auth-brand-logo-row">
              <div className="brotar-auth-brand-icon-wrap">
                <Sprout size={24} />
              </div>
              <span className="brotar-auth-brand-name">brotar<span>.</span></span>
            </div>
            <h2 className="brotar-auth-form-title">Bienvenido de vuelta</h2>
            <p className="brotar-auth-form-subtitle">
              Ingresa tus credenciales para acceder a tu cuenta.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="brotar-auth-form-body" noValidate>
            {/* Campo: Correo Electrónico */}
            <div className={`brotar-auth-input-group ${fieldErrors.email ? 'is-invalid' : ''}`}>
              <label htmlFor="login-email" className="brotar-auth-input-label">
                <span>Correo Electrónico</span>
              </label>
              <div className="brotar-auth-input-field-wrap">
                <Mail size={18} className="field-icon-left" />
                <input
                  id="login-email"
                  type="email"
                  placeholder="tu@correo.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) {
                      validateField('email', e.target.value);
                    }
                  }}
                  onBlur={() => validateField('email', email)}
                  autoComplete="email"
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
                  disabled={isSubmitting}
                />
              </div>
              {fieldErrors.email && (
                <div id="login-email-error" className="brotar-auth-inline-error">
                  <AlertCircle size={14} />
                  <span>{fieldErrors.email}</span>
                </div>
              )}
            </div>

            {/* Campo: Contraseña */}
            <div className={`brotar-auth-input-group ${fieldErrors.password ? 'is-invalid' : ''}`}>
              <div className="brotar-auth-input-label">
                <span>Contraseña</span>
              </div>
              <div className="brotar-auth-input-field-wrap">
                <Lock size={18} className="field-icon-left" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) {
                      validateField('password', e.target.value);
                    }
                  }}
                  onBlur={() => validateField('password', password)}
                  autoComplete="current-password"
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
                  disabled={isSubmitting}
                />
                <button
                  type="button"
                  className="brotar-auth-password-toggle-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  tabIndex={-1}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {fieldErrors.password && (
                <div id="login-password-error" className="brotar-auth-inline-error">
                  <AlertCircle size={14} />
                  <span>{fieldErrors.password}</span>
                </div>
              )}
            </div>

            {/* Olvidaste tu contraseña */}
            <div className="brotar-auth-forgot-row">
              <button
                type="button"
                className="brotar-auth-forgot-link"
                onClick={() => onNavigate?.('recover-password')}
                disabled={isSubmitting}
              >
                ¿Olvidaste tu contraseña?
              </button>
            </div>

            {/* Error global de API */}
            {formError && (
              <div className="brotar-auth-alert-box" role="alert">
                <AlertCircle size={18} />
                <span>{formError}</span>
              </div>
            )}

            {/* Botón Submit */}
            <button
              type="submit"
              className="brotar-auth-submit-btn"
              disabled={isSubmitting}
            >
              <span>{isSubmitting ? 'Iniciando sesión…' : 'Ingresar a mi cuenta'}</span>
              <ArrowRight size={18} />
            </button>
          </form>

          {/* Switch a Registro */}
          <div className="brotar-auth-switch-box">
            <span>¿Aún no tienes una cuenta?</span>
            <button
              type="button"
              className="brotar-auth-switch-btn"
              onClick={() => onNavigate?.('register')}
              disabled={isSubmitting}
            >
              Regístrate gratis aquí
            </button>
          </div>

          {/* Seguridad y Privacidad */}
          <div className="brotar-auth-trust-footer">
            <Lock size={13} />
            <span>Conexión cifrada de extremo a extremo · Privacidad Brotar</span>
          </div>
        </div>
      </div>
    </div>
  );
};
