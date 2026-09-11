import type { FC, FormEvent } from 'react';
import { useState } from 'react';
import { Sprout, Heart, Leaf } from 'lucide-react';
import { Card, Button } from '../../../shared/index.ts';

export interface RegisterPageProps {
  onNavigate?: (route: string) => void;
  onSuccess?: () => void;
}

export const RegisterPage: FC<RegisterPageProps> = ({ onNavigate, onSuccess }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'creator' | 'sponsor'>('sponsor');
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
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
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
              required
            />
          </div>

          <div className="form-group">
            <label>Tipo de Perfil</label>
            <div className="role-selector">
              <button
                type="button"
                className={`role-tab ${role === 'sponsor' ? 'active' : ''}`}
                onClick={() => setRole('sponsor')}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', justifyContent: 'center' }}
              >
                <Heart size={16} />
                <span>Patrocinador / Ciudadano</span>
              </button>
              <button
                type="button"
                className={`role-tab ${role === 'creator' ? 'active' : ''}`}
                onClick={() => setRole('creator')}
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
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <Button type="submit" fullWidth size="lg">
            Crear Cuenta
          </Button>
        </form>

        <div className="auth-switch">
          <span>¿Ya tienes una cuenta?</span>
          <button
            type="button"
            className="link-btn highlight"
            onClick={() => onNavigate?.('login')}
          >
            Inicia sesión
          </button>
        </div>
      </Card>
    </div>
  );
};
