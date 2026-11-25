import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';

/** Minutos sin actividad antes de cerrar la sesion (configurable con SESSION_IDLE_MINUTES). */
export function sessionIdleTimeoutMs(): number {
  const minutes = Number(process.env.SESSION_IDLE_MINUTES);
  return (Number.isFinite(minutes) && minutes > 0 ? minutes : 30) * 60_000;
}

/** Duracion maxima del token aunque haya actividad (configurable con JWT_EXPIRATION, en horas o '8h'). */
export function jwtExpiresInSeconds(): number {
  const raw = (process.env.JWT_EXPIRATION ?? '').trim();
  const match = /^(\d+)\s*([smhd]?)$/i.exec(raw);
  if (!match) return 8 * 3600;
  const value = Number(match[1]);
  const unit = (match[2] || 's').toLowerCase();
  const factor = unit === 'd' ? 86_400 : unit === 'h' ? 3600 : unit === 'm' ? 60 : 1;
  // Tope de 12 h: un token de varios dias mantenia la sesion abierta (observacion de QA).
  return Math.min(value * factor, 12 * 3600);
}

export type SessionCheck = 'ok' | 'replaced' | 'idle' | 'ended';

/** Marca de "sesion cerrada": ningun token sirve hasta un nuevo login. */
const CLOSED = '';

/**
 * Una sola sesion activa por usuario.
 *
 * Al iniciar sesion se genera un id de sesion (sid) que viaja en el JWT. Si
 * el usuario entra desde otro navegador, el sid cambia y el token anterior
 * deja de servir. Tambien se cierra la sesion tras un tiempo sin actividad.
 *
 * Se guarda en memoria del proceso para no tocar la base compartida: si el
 * servidor se reinicia, el primer token valido que llegue vuelve a quedar
 * como sesion activa. Con varias replicas habria que llevarlo a Redis o a BD.
 */
@Injectable()
export class ActiveSessionRegistry {
  private readonly sessions = new Map<string, { sid: string; lastSeen: number }>();

  public start(userId: string, now = Date.now()): string {
    const sid = randomUUID();
    this.sessions.set(userId, { sid, lastSeen: now });
    return sid;
  }

  public touch(userId: string, sid: string, now = Date.now()): SessionCheck {
    const current = this.sessions.get(userId);
    if (!current) {
      this.sessions.set(userId, { sid, lastSeen: now });
      return 'ok';
    }
    if (current.sid === CLOSED) return 'ended';
    if (current.sid !== sid) return 'replaced';
    if (now - current.lastSeen > sessionIdleTimeoutMs()) {
      this.sessions.set(userId, { sid: CLOSED, lastSeen: now });
      return 'idle';
    }
    current.lastSeen = now;
    return 'ok';
  }

  public end(userId: string, sid: string, now = Date.now()): void {
    if (this.sessions.get(userId)?.sid === sid) this.sessions.set(userId, { sid: CLOSED, lastSeen: now });
  }
}
