import { ActiveSessionRegistry, jwtExpiresInSeconds, sessionIdleTimeoutMs } from './active-session.registry';

describe('ActiveSessionRegistry (una sesion activa por usuario)', () => {
  const user = '11111111-1111-4111-8111-111111111111';

  it('keeps only the newest session per user', () => {
    const registry = new ActiveSessionRegistry();
    const first = registry.start(user, 0);
    const second = registry.start(user, 1000);
    expect(registry.touch(user, first, 2000)).toBe('replaced');
    expect(registry.touch(user, second, 2000)).toBe('ok');
  });

  it('closes the session after the idle timeout', () => {
    const registry = new ActiveSessionRegistry();
    const sid = registry.start(user, 0);
    expect(registry.touch(user, sid, sessionIdleTimeoutMs() - 1)).toBe('ok');
    expect(registry.touch(user, sid, sessionIdleTimeoutMs() * 3)).toBe('idle');
    // El mismo token no revive despues del cierre por inactividad.
    expect(registry.touch(user, sid, sessionIdleTimeoutMs() * 3 + 1)).toBe('ended');
  });

  it('activity refreshes the idle timer', () => {
    const registry = new ActiveSessionRegistry();
    const sid = registry.start(user, 0);
    const step = sessionIdleTimeoutMs() - 1000;
    expect(registry.touch(user, sid, step)).toBe('ok');
    expect(registry.touch(user, sid, step * 2)).toBe('ok');
  });

  it('logout ends only the matching session', () => {
    const registry = new ActiveSessionRegistry();
    const sid = registry.start(user, 0);
    registry.end(user, 'other-session');
    expect(registry.touch(user, sid, 10)).toBe('ok');
    registry.end(user, sid);
    // Tras cerrar sesion el token viejo ya no sirve; solo un login nuevo abre otra.
    expect(registry.touch(user, sid, 20)).toBe('ended');
    const next = registry.start(user, 30);
    expect(registry.touch(user, next, 40)).toBe('ok');
  });

  it('caps the token lifetime at 12 hours even if JWT_EXPIRATION says 7d', () => {
    const previous = process.env.JWT_EXPIRATION;
    process.env.JWT_EXPIRATION = '7d';
    expect(jwtExpiresInSeconds()).toBe(12 * 3600);
    process.env.JWT_EXPIRATION = '2h';
    expect(jwtExpiresInSeconds()).toBe(2 * 3600);
    process.env.JWT_EXPIRATION = previous;
  });
});
