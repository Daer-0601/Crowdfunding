import type { FC, FormEvent } from 'react';
import { useEffect, useState } from 'react';
import { Mail, Lock, CheckCircle2, ArrowLeft } from 'lucide-react';
import '../AuthPages.css';
import { AuthArtSide } from '../components/AuthArtSide.tsx';
import { authApi } from '../../../shared/api/authApi.ts';
import { useAuth } from '../context/useAuth.ts';
import { validateEmail, validatePassword } from '../utils/validateAuthFields.ts';

export interface RecoverPasswordPageProps { onNavigate?: (route: string) => void; onBack?: () => void; }

export const RecoverPasswordPage: FC<RecoverPasswordPageProps> = ({ onNavigate, onBack }) => {
  const { logout } = useAuth();
  const [token, setToken] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('token') || new URLSearchParams(window.location.search).get('token') || '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [resetDone, setResetDone] = useState(false);
  const isReset = Boolean(token);
  const invalidLink = isReset && !/^[a-f0-9]{64}$/.test(token);
  useEffect(() => {
    if (!token) return;
    // Keep the secret only in memory, not in history, logs or persistent storage.
    const url = new URL(window.location.href);
    url.hash = ''; url.searchParams.delete('token');
    window.history.replaceState(window.history.state, '', url.pathname + url.search);
  }, [token]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (isSubmitting) return;
    const validation = isReset ? validatePassword(password) || (password !== confirmation ? 'Las contraseñas no coinciden.' : null) : validateEmail(email);
    if (validation) { setError(validation); return; }
    setError(null); setIsSubmitting(true);
    try {
      if (isReset) {
        await authApi.resetPassword(token, password);
        logout(); setToken(''); setPassword(''); setConfirmation(''); setResetDone(true);
      } else {
        await authApi.forgotPassword(email.trim().toLowerCase()); setSubmitted(true);
      }
    } catch {
      setError(isReset ? 'No pudimos actualizar la contraseña. El enlace puede haber vencido o ya fue utilizado. Solicita uno nuevo si el problema continúa.' : 'No pudimos procesar la solicitud. Inténtalo de nuevo en unos momentos.');
    } finally { setIsSubmitting(false); }
  };
  const requestNewLink = () => { setToken(''); setSubmitted(false); setError(null); setPassword(''); setConfirmation(''); };

  return <div className="brotar-auth-split-layout"><AuthArtSide /><div className="brotar-auth-form-pane"><div className="brotar-auth-form-card">
    {onBack ? <button type="button" className="brotar-auth-back-btn" onClick={onBack}><ArrowLeft size={16} aria-hidden="true" />Volver</button> : null}
    <div className="brotar-auth-head"><h1 className="brotar-auth-title">{resetDone ? 'Contraseña actualizada' : isReset ? 'Elige tu nueva contraseña' : 'Recuperar contraseña'}</h1><p className="brotar-auth-subtitle">{resetDone ? 'Inicia sesión con tu nueva contraseña.' : isReset ? 'El enlace es de un solo uso y vence a los 15 minutos.' : 'Te enviaremos un enlace para elegir una nueva contraseña. Tu clave actual no cambiará hasta que lo confirmes.'}</p></div>
    {error ? <p className="brotar-banner-error" role="alert">{error}</p> : null}
    {resetDone || submitted ? <div className="brotar-recovery-success-box"><CheckCircle2 size={32} aria-hidden="true" /><h2 className="brotar-recovery-success-title">{resetDone ? 'Ya puedes entrar' : 'Revisa tu correo'}</h2><p className="brotar-recovery-success-text">{resetDone ? 'Tus sesiones anteriores ya no son válidas.' : 'Si la cuenta está registrada, recibirás un enlace. Revisa también la carpeta de spam. Si no lo solicitaste, puedes ignorarlo.'}</p><button type="button" className="brotar-action-btn" onClick={() => onNavigate?.('login')}>Ir a iniciar sesión</button></div> : invalidLink ? <div role="alert"><p>El enlace de recuperación no es válido.</p><button className="brotar-action-btn" type="button" onClick={requestNewLink}>Solicitar un nuevo enlace</button></div> : <form onSubmit={handleSubmit} className="brotar-auth-form" noValidate>
      {isReset ? <>{[{ id: 'reset-password', label: 'Nueva contraseña', value: password, update: setPassword }, { id: 'reset-confirmation', label: 'Repite la nueva contraseña', value: confirmation, update: setConfirmation }].map(field => <div className="brotar-field" key={field.id}><label className="brotar-label" htmlFor={field.id}>{field.label}</label><div className="brotar-input-wrapper"><Lock size={17} className="brotar-input-icon" aria-hidden="true" /><input id={field.id} type="password" className="brotar-input brotar-input--with-icon" autoComplete="new-password" minLength={8} maxLength={72} required value={field.value} disabled={isSubmitting} onChange={event => field.update(event.target.value)} /></div></div>)}</> : <div className="brotar-field"><label htmlFor="recover-email" className="brotar-label">Correo electrónico</label><div className="brotar-input-wrapper"><Mail size={17} className="brotar-input-icon" aria-hidden="true" /><input id="recover-email" type="email" className="brotar-input brotar-input--with-icon" placeholder="nombre@ejemplo.com" value={email} onChange={event => setEmail(event.target.value)} autoComplete="email" disabled={isSubmitting} required /></div></div>}
      <button type="submit" className="brotar-action-btn" disabled={isSubmitting}>{isSubmitting ? 'Procesando…' : isReset ? 'Guardar nueva contraseña' : 'Enviar enlace'}</button>
      {isReset ? <button type="button" className="brotar-inline-link" onClick={requestNewLink}>Solicitar otro enlace</button> : null}
    </form>}
    <div className="brotar-auth-foot"><button type="button" className="brotar-inline-link" onClick={() => onNavigate?.('login')}>Volver a iniciar sesión</button></div>
  </div></div></div>;
};
