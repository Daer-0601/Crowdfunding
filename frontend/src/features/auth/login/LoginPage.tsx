import type { FC, FormEvent } from 'react';
import { useState } from 'react';
import { Sprout } from 'lucide-react';
import { Card, Button } from '../../../shared/index.ts';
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
    <div className="auth-page-container">
      <Card padding="lg" className="auth-card">
        <div className="auth-header">
          <span className="auth-icon" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
            <Sprout size={32} color="#059669" />
          </span>
          <h2>Iniciar Sesión en Brotar</h2>
          <p>Ingresa a tu cuenta para gestionar tus proyectos o aportes.</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          <div className={`form-group ${fieldErrors.email ? 'has-error' : ''}`}>
            <label htmlFor="login-email">Correo Electrónico</label>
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
            {fieldErrors.email ? (
              <span id="login-email-error" className="field-error">
                {fieldErrors.email}
              </span>
            ) : null}
          </div>

          <div className={`form-group ${fieldErrors.password ? 'has-error' : ''}`}>
            <label htmlFor="login-password">Contraseña</label>
            <input
              id="login-password"
              type="password"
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
            {fieldErrors.password ? (
              <span id="login-password-error" className="field-error">
                {fieldErrors.password}
              </span>
            ) : null}
          </div>

          {formError ? <p className="auth-error" role="alert">{formError}</p> : null}

          <div className="form-footer-links">
            <button
              type="button"
              className="link-btn"
              onClick={() => onNavigate?.('recover-password')}
              disabled={isSubmitting}
            >
              ¿Olvidaste tu contraseña?
            </button>
          </div>

          <Button type="submit" fullWidth size="lg" disabled={isSubmitting}>
            {isSubmitting ? 'Ingresando…' : 'Ingresar'}
          </Button>
        </form>

        <div className="auth-switch">
          <span>¿No tienes una cuenta?</span>
          <button
            type="button"
            className="link-btn highlight"
            onClick={() => onNavigate?.('register')}
            disabled={isSubmitting}
          >
            Regístrate aquí
          </button>
        </div>
      </Card>
    </div>
  );
};
