import type { FC, FormEvent } from 'react';
import { useState } from 'react';
import { Sprout, Heart, Leaf } from 'lucide-react';
import { Card, Button } from '../../../shared/index.ts';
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
    <div className="auth-page-container">
      <Card padding="lg" className="auth-card">
        <div className="auth-header">
          <span className="auth-icon" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
            <Sprout size={32} color="#059669" />
          </span>
          <h2>Únete a la Comunidad Brotar</h2>
          <p>Crea tu cuenta como patrocinador o creador de iniciativas verdes.</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          <div className={`form-group ${fieldErrors.fullName ? 'has-error' : ''}`}>
            <label htmlFor="reg-name">Nombre Completo o Empresa</label>
            <input
              id="reg-name"
              type="text"
              placeholder="Ej. Ana Pérez o Fundación Río Verde"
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
            {fieldErrors.fullName ? (
              <span id="reg-name-error" className="field-error">
                {fieldErrors.fullName}
              </span>
            ) : null}
          </div>

          <div className={`form-group ${fieldErrors.email ? 'has-error' : ''}`}>
            <label htmlFor="reg-email">Correo Electrónico</label>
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
            {fieldErrors.email ? (
              <span id="reg-email-error" className="field-error">
                {fieldErrors.email}
              </span>
            ) : null}
          </div>

          <div className={`form-group ${fieldErrors.role ? 'has-error' : ''}`}>
            <label>Tipo de Perfil</label>
            <div className="role-selector" role="group" aria-label="Tipo de perfil">
              <button
                type="button"
                className={`role-tab ${role === 'sponsor' ? 'active' : ''}`}
                onClick={() => {
                  setRole('sponsor');
                  setFieldError('role', validateRegisterRole('sponsor'));
                }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', justifyContent: 'center' }}
                disabled={isSubmitting}
              >
                <Heart size={16} />
                <span>Patrocinador / Ciudadano</span>
              </button>
              <button
                type="button"
                className={`role-tab ${role === 'creator' ? 'active' : ''}`}
                onClick={() => {
                  setRole('creator');
                  setFieldError('role', validateRegisterRole('creator'));
                }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', justifyContent: 'center' }}
                disabled={isSubmitting}
              >
                <Leaf size={16} />
                <span>Creador de Proyectos</span>
              </button>
            </div>
            {fieldErrors.role ? (
              <span className="field-error">{fieldErrors.role}</span>
            ) : null}
          </div>

          <div className={`form-group ${fieldErrors.password ? 'has-error' : ''}`}>
            <label htmlFor="reg-password">Contraseña</label>
            <input
              id="reg-password"
              type="password"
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
            {fieldErrors.password ? (
              <span id="reg-password-error" className="field-error">
                {fieldErrors.password}
              </span>
            ) : null}
          </div>

          {formError ? <p className="auth-error" role="alert">{formError}</p> : null}

          <Button type="submit" fullWidth size="lg" disabled={isSubmitting}>
            {isSubmitting ? 'Creando cuenta…' : 'Crear Cuenta'}
          </Button>
        </form>

        <div className="auth-switch">
          <span>¿Ya tienes una cuenta?</span>
          <button
            type="button"
            className="link-btn highlight"
            onClick={() => onNavigate?.('login')}
            disabled={isSubmitting}
          >
            Inicia sesión
          </button>
        </div>
      </Card>
    </div>
  );
};
