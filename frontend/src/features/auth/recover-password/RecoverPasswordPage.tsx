import type { FC, FormEvent } from 'react';
import { useState } from 'react';
import { Card, Button } from '../../../shared/index.ts';

export interface RecoverPasswordPageProps {
  onNavigate?: (route: string) => void;
}

export const RecoverPasswordPage: FC<RecoverPasswordPageProps> = ({ onNavigate }) => {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSent(true);
  };

  return (
    <div className="auth-page-container">
      <Card padding="lg" className="auth-card">
        <div className="auth-header">
          <span className="auth-icon">🔑</span>
          <h2>Recuperar Contraseña</h2>
          <p>Te enviaremos un enlace seguro para restablecer tu acceso.</p>
        </div>

        {sent ? (
          <div className="recovery-success">
            <p className="success-msg">
              ✓ Hemos enviado las instrucciones a <strong>{email}</strong> si está registrado en nuestro sistema.
            </p>
            <Button fullWidth onClick={() => onNavigate?.('login')}>
              Volver al Inicio de Sesión
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-group">
              <label htmlFor="recover-email">Correo Electrónico</label>
              <input
                id="recover-email"
                type="email"
                placeholder="tu@correo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <Button type="submit" fullWidth size="lg">
              Enviar Enlace
            </Button>

            <div className="auth-switch">
              <button
                type="button"
                className="link-btn"
                onClick={() => onNavigate?.('login')}
              >
                ← Volver a Iniciar Sesión
              </button>
            </div>
          </form>
        )}
      </Card>
    </div>
  );
};
