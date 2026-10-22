import type { FC, FormEvent } from 'react';
import { useState } from 'react';
import {
  Sprout,
  Heart,
  Leaf,
  Mail,
  Lock,
  User,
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
import {
  normalizeFullName,
  validateEmail,
  validateFullName,
  validatePassword,
  validateRegisterRole,
} from '../utils/validateAuthFields.ts';

export interface RegisterPageProps {
  onNavigate?: (route: string) => void;
  onSuccess?: (route: string, role: UserRole) => void;
}

interface RegisterFieldErrors {
  fullName?: string;
  email?: string;
  role?: string;
  password?: string;
}

export const RegisterPage: FC<RegisterPageProps> = ({ onNavigate, onSuccess }) => {
  const { register } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'creator' | 'sponsor'>('sponsor');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<RegisterFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const setFieldError = (field: keyof RegisterFieldErrors, message: string | null) => {
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (message) {
        next[field] = message;
      } else {
        delete next[field];
      }
      return next;
    });
  };

  const validateAll = (): boolean => {
    const nextErrors: RegisterFieldErrors = {};
    const fullNameError = validateFullName(fullName);
    const emailError = validateEmail(email);
    const roleError = validateRegisterRole(role);
    const passwordError = validatePassword(password);

    if (fullNameError) nextErrors.fullName = fullNameError;
    if (emailError) nextErrors.email = emailError;
    if (roleError) nextErrors.role = roleError;
    if (passwordError) nextErrors.password = passwordError;

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!validateAll()) {
      return;
    }

    setIsSubmitting(true);
    try {
      const user = await register({
        fullName: normalizeFullName(fullName),
        email: email.trim(),
        password,
        role,
      });
      const nextRoute = homeRouteForRole(user.role);
      onSuccess?.(nextRoute, user.role);
    } catch (err) {
      setFormError(getApiErrorMessage(err, 'No se pudo crear la cuenta'));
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
              <span>Comunidad de Impacto Positivo</span>
            </div>

            <h1 className="brotar-auth-hero-title">
              Siembra hoy los proyectos del <span>mañana</span>.
            </h1>

            <p className="brotar-auth-hero-desc">
              Únete a Brotar como patrocinador para canalizar microinversiones a causas ecológicas o como creador para financiar tu iniciativa comunitaria.
            </p>

            <div className="brotar-auth-features-list">
              <div className="brotar-auth-feature-item">
                <div className="brotar-auth-feature-icon-box">
                  <Trees size={18} />
                </div>
                <div className="brotar-auth-feature-content">
                  <h4>Financiamiento Ágil y Ético</h4>
                  <p>Mecanismos todo-o-nada y flexibles con contratos claros y trazabilidad contable.</p>
                </div>
              </div>

              <div className="brotar-auth-feature-item">
                <div className="brotar-auth-feature-icon-box">
                  <ShieldCheck size={18} />
                </div>
                <div className="brotar-auth-feature-content">
                  <h4>Verificación de Identidad (KYC)</h4>
                  <p>Seguridad jurídica y respaldo institucional para cada participante en la red.</p>
                </div>
              </div>

              <div className="brotar-auth-feature-item">
                <div className="brotar-auth-feature-icon-box">
                  <CheckCircle2 size={18} />
                </div>
                <div className="brotar-auth-feature-content">
                  <h4>Recompensas e Impacto</h4>
                  <p>Recibe beneficios simbólicos o productos sostenibles por impulsar la transición verde.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="brotar-auth-hero-footer">
            <div className="brotar-auth-hero-stats-row">
              <div className="brotar-auth-stat-col">
                <strong>0%</strong>
                <span>Comisión Oculta</span>
              </div>
              <div className="brotar-auth-stat-col">
                <strong>100%</strong>
                <span>Auditable</span>
              </div>
              <div className="brotar-auth-stat-col">
                <strong>24/7</strong>
                <span>Soporte Ético</span>
              </div>
            </div>
          </div>
        </div>

        {/* =======================================================
            COLUMNA DERECHA: FORMULARIO INTERACTIVO DE REGISTRO
            ======================================================= */}
        <div className="brotar-auth-form-pane">
          <div className="brotar-auth-form-header">
            <div className="brotar-auth-brand-logo-row">
              <div className="brotar-auth-brand-icon-wrap">
                <Sprout size={24} />
              </div>
              <span className="brotar-auth-brand-name">brotar<span>.</span></span>
            </div>
            <h2 className="brotar-auth-form-title">Crea tu cuenta en Brotar</h2>
            <p className="brotar-auth-form-subtitle">
              Elige tu rol y completa el formulario para comenzar.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="brotar-auth-form-body" noValidate>
            {/* Campo: Tipo de Perfil (Interactive Role Cards) */}
            <div className="brotar-auth-input-group">
              <span className="brotar-auth-input-label">¿Cómo deseas participar?</span>
              <div className="brotar-auth-role-grid" role="radiogroup" aria-label="Tipo de perfil">
                {/* Opción 1: Patrocinador */}
                <button
                  type="button"
                  className={`brotar-auth-role-card ${role === 'sponsor' ? 'is-selected' : ''}`}
                  onClick={() => {
                    setRole('sponsor');
                    setFieldError('role', validateRegisterRole('sponsor'));
                  }}
                  disabled={isSubmitting}
                  role="radio"
                  aria-checked={role === 'sponsor'}
                >
                  <div className="brotar-auth-role-card-top">
                    <div className="brotar-auth-role-icon">
                      <Heart size={18} />
                    </div>
                    <div className="brotar-auth-role-radio-dot" />
                  </div>
                  <span className="brotar-auth-role-title">Patrocinador</span>
                  <span className="brotar-auth-role-desc">Quiero aportar y financiar proyectos</span>
                </button>

                {/* Opción 2: Creador */}
                <button
                  type="button"
                  className={`brotar-auth-role-card ${role === 'creator' ? 'is-selected' : ''}`}
                  onClick={() => {
                    setRole('creator');
                    setFieldError('role', validateRegisterRole('creator'));
                  }}
                  disabled={isSubmitting}
                  role="radio"
                  aria-checked={role === 'creator'}
                >
                  <div className="brotar-auth-role-card-top">
                    <div className="brotar-auth-role-icon">
                      <Leaf size={18} />
                    </div>
                    <div className="brotar-auth-role-radio-dot" />
                  </div>
                  <span className="brotar-auth-role-title">Creador</span>
                  <span className="brotar-auth-role-desc">Quiero publicar proyectos y recaudar</span>
                </button>
              </div>
              {fieldErrors.role && (
                <div className="brotar-auth-inline-error">
                  <AlertCircle size={14} />
                  <span>{fieldErrors.role}</span>
                </div>
              )}
            </div>

            {/* Campo: Nombre Completo o Empresa */}
            <div className={`brotar-auth-input-group ${fieldErrors.fullName ? 'is-invalid' : ''}`}>
              <label htmlFor="reg-name" className="brotar-auth-input-label">
                <span>{role === 'creator' ? 'Nombre o Razón Social' : 'Nombre Completo'}</span>
              </label>
              <div className="brotar-auth-input-field-wrap">
                <User size={18} className="field-icon-left" />
                <input
                  id="reg-name"
                  type="text"
                  placeholder={role === 'creator' ? 'Ej. Fundación Río Verde o Ana Pérez' : 'Ej. Ana Pérez'}
                  maxLength={100}
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (fieldErrors.fullName) {
                      setFieldError('fullName', validateFullName(e.target.value));
                    }
                  }}
                  onBlur={() => setFieldError('fullName', validateFullName(fullName))}
                  autoComplete="name"
                  aria-invalid={Boolean(fieldErrors.fullName)}
                  aria-describedby={fieldErrors.fullName ? 'reg-name-error' : undefined}
                  disabled={isSubmitting}
                />
              </div>
              {fieldErrors.fullName && (
                <div id="reg-name-error" className="brotar-auth-inline-error">
                  <AlertCircle size={14} />
                  <span>{fieldErrors.fullName}</span>
                </div>
              )}
            </div>

            {/* Campo: Correo Electrónico */}
            <div className={`brotar-auth-input-group ${fieldErrors.email ? 'is-invalid' : ''}`}>
              <label htmlFor="reg-email" className="brotar-auth-input-label">
                <span>Correo Electrónico</span>
              </label>
              <div className="brotar-auth-input-field-wrap">
                <Mail size={18} className="field-icon-left" />
                <input
                  id="reg-email"
                  type="email"
                  placeholder="tu@correo.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) {
                      setFieldError('email', validateEmail(e.target.value));
                    }
                  }}
                  onBlur={() => setFieldError('email', validateEmail(email))}
                  autoComplete="email"
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? 'reg-email-error' : undefined}
                  disabled={isSubmitting}
                />
              </div>
              {fieldErrors.email && (
                <div id="reg-email-error" className="brotar-auth-inline-error">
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
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Mínimo 8 caracteres"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) {
                      setFieldError('password', validatePassword(e.target.value));
                    }
                  }}
                  onBlur={() => setFieldError('password', validatePassword(password))}
                  autoComplete="new-password"
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? 'reg-password-error' : undefined}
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
                <div id="reg-password-error" className="brotar-auth-inline-error">
                  <AlertCircle size={14} />
                  <span>{fieldErrors.password}</span>
                </div>
              )}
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
              <span>{isSubmitting ? 'Creando tu cuenta…' : 'Crear mi cuenta gratis'}</span>
              <ArrowRight size={18} />
            </button>
          </form>

          {/* Switch a Login */}
          <div className="brotar-auth-switch-box">
            <span>¿Ya tienes una cuenta registrada?</span>
            <button
              type="button"
              className="brotar-auth-switch-btn"
              onClick={() => onNavigate?.('login')}
              disabled={isSubmitting}
            >
              Inicia sesión aquí
            </button>
          </div>

          {/* Seguridad y Privacidad */}
          <div className="brotar-auth-trust-footer">
            <Lock size={13} />
            <span>Tus datos están protegidos bajo protocolos de privacidad y cifrado SSL</span>
          </div>
        </div>
      </div>
    </div>
  );
};
