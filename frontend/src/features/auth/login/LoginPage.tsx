import type { FC, FormEvent } from 'react';
import { useState } from 'react';
import { Sprout } from 'lucide-react';
import { Card, Button } from '../../../shared/index.ts';

export interface LoginPageProps {
  onNavigate?: (route: string) => void;
  onSuccess?: () => void;
}

export const LoginPage: FC<LoginPageProps> = ({ onNavigate, onSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSuccess?.();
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
              required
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
              required
            />
          </div>

          <div className="form-footer-links">
            <button
              type="button"
              className="link-btn"
              onClick={() => onNavigate?.('recover-password')}
            >
              ¿Olvidaste tu contraseña?
            </button>
          </div>

          <Button type="submit" fullWidth size="lg">
            Ingresar
          </Button>
        </form>

        <div className="auth-switch">
          <span>¿No tienes una cuenta?</span>
          <button
            type="button"
            className="link-btn highlight"
            onClick={() => onNavigate?.('register')}
          >
            Regístrate aquí
          </button>
        </div>
      </Card>
    </div>
  );
};
