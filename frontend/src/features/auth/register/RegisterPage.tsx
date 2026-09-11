import type { FC, FormEvent } from 'react';
import { useState } from 'react';
import { Sprout, Heart, Leaf } from 'lucide-react';
import { Card, Button } from '../../../shared/index.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { homeRouteForRole } from '../utils/roleHome.ts';
import { getApiErrorMessage } from '../utils/getApiErrorMessage.ts';

export interface RegisterPageProps {
  onNavigate?: (route: string) => void;
  onSuccess?: (route: string) => void;
}

export const RegisterPage: FC<RegisterPageProps> = ({ onNavigate, onSuccess }) => {
  const { register } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'creator' | 'sponsor'>('sponsor');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres');
      return;
    }

    setIsSubmitting(true);
    try {
      const user = await register({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        role,
      });
      const nextRoute = homeRouteForRole(user.role);
      onSuccess?.(nextRoute);
    } catch (err) {
      setError(getApiErrorMessage(err, 'No se pudo crear la cuenta'));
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

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label htmlFor="reg-name">Nombre Completo o Empresa</label>
            <input
              id="reg-name"
              type="text"
              placeholder="Tu nombre"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              autoComplete="name"
              required
              disabled={isSubmitting}
            />
          </div>

          <div className="form-group">
            <label htmlFor="reg-email">Correo Electrónico</label>
            <input
              id="reg-email"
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
            <label>Tipo de Perfil</label>
            <div className="role-selector">
              <button
                type="button"
                className={`role-tab ${role === 'sponsor' ? 'active' : ''}`}
                onClick={() => setRole('sponsor')}
                disabled={isSubmitting}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', justifyContent: 'center' }}
              >
                <Heart size={16} />
                <span>Patrocinador / Ciudadano</span>
              </button>
              <button
                type="button"
                className={`role-tab ${role === 'creator' ? 'active' : ''}`}
                onClick={() => setRole('creator')}
                disabled={isSubmitting}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', justifyContent: 'center' }}
              >
                <Leaf size={16} />
                <span>Creador de Proyectos</span>
              </button>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="reg-password">Contraseña</label>
            <input
              id="reg-password"
              type="password"
              placeholder="Mínimo 8 caracteres"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              minLength={8}
              required
              disabled={isSubmitting}
            />
          </div>

          {error ? <p className="auth-error" role="alert">{error}</p> : null}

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
