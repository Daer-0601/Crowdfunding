import type { FC, FormEvent } from 'react';
import { useState } from 'react';
import { Sprout } from 'lucide-react';
import { Card, Button } from '../../../shared/index.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { homeRouteForRole } from '../utils/roleHome.ts';
import { getApiErrorMessage } from '../utils/getApiErrorMessage.ts';

export interface LoginPageProps {
  onNavigate?: (route: string) => void;
  onSuccess?: (route: string) => void;
}

export const LoginPage: FC<LoginPageProps> = ({ onNavigate, onSuccess }) => {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const user = await login({ email: email.trim(), password });
      const nextRoute = homeRouteForRole(user.role);
      onSuccess?.(nextRoute);
    } catch (err) {
      setError(getApiErrorMessage(err, 'No se pudo iniciar sesión'));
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

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label htmlFor="login-email">Correo Electrónico</label>
            <input
              id="login-email"
              type="email"
              placeholder="tu@correo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
              disabled={isSubmitting}
            />
          </div>

          <div className="form-group">
            <label htmlFor="login-password">Contraseña</label>
            <input
              id="login-password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
              disabled={isSubmitting}
            />
          </div>

          {error ? <p className="auth-error" role="alert">{error}</p> : null}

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
