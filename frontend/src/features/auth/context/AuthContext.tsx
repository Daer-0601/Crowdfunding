import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FC,
  type ReactNode,
} from 'react';
import {
  authApi,
  type LoginPayload,
  type RegisterPayload,
} from '../../../shared/api/authApi.ts';
import { AUTH_UNAUTHORIZED_EVENT } from '../../../shared/api/apiClient.ts';
import { setSessionNotice } from '../../../shared/api/sessionNotice.ts';
import type { UserProfile } from '../../../shared/types/index.ts';
import { homeRouteForRole } from '../utils/roleHome.ts';
import { AuthContext } from './auth-context.ts';
import type { AuthContextValue } from './auth-context.types.ts';

export type { AuthContextValue } from './auth-context.types.ts';

export interface AuthProviderProps {
  children: ReactNode;
}

/** Igual que SESSION_IDLE_MINUTES del backend: 30 minutos sin actividad cierran la sesion. */
const IDLE_LIMIT_MS = 30 * 60 * 1000;
const ACTIVITY_EVENTS = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart'] as const;

function hasStoredAccessToken(): boolean {
  return Boolean(localStorage.getItem('brotar_access_token'));
}

export const AuthProvider: FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isBootstrapping, setIsBootstrapping] = useState(hasStoredAccessToken);

  const logout = useCallback(() => {
    authApi.logout();
    setUser(null);
  }, []);

  const hydrateSession = useCallback(async () => {
    const token = localStorage.getItem('brotar_access_token');
    if (!token) {
      setUser(null);
      setIsBootstrapping(false);
      return null;
    }

    try {
      const me = await authApi.getMe();
      setUser(me);
      return me;
    } catch {
      authApi.logout();
      setUser(null);
      return null;
    } finally {
      setIsBootstrapping(false);
    }
  }, []);

  useEffect(() => {
    if (!hasStoredAccessToken()) {
      return;
    }

    let cancelled = false;

    void (async () => {
      try {
        const me = await authApi.getMe();
        if (!cancelled) {
          setUser(me);
        }
      } catch {
        authApi.logout();
        if (!cancelled) {
          setUser(null);
        }
      } finally {
        if (!cancelled) {
          setIsBootstrapping(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const userId = user?.id ?? null;

  // Cierre por inactividad y sincronizacion entre pestanas (observacion de QA: timeout).
  useEffect(() => {
    if (!userId) return;
    let lastActivity = Date.now();
    const markActivity = () => {
      lastActivity = Date.now();
    };
    const closeSession = (notice: string | null) => {
      if (notice) setSessionNotice(notice);
      authApi.logout();
      setUser(null);
      window.dispatchEvent(new CustomEvent(AUTH_UNAUTHORIZED_EVENT));
    };
    ACTIVITY_EVENTS.forEach((name) => window.addEventListener(name, markActivity, { passive: true }));
    const timer = window.setInterval(() => {
      if (Date.now() - lastActivity > IDLE_LIMIT_MS) {
        closeSession('Tu sesión se cerró por inactividad (30 minutos). Inicia sesión nuevamente.');
      }
    }, 30_000);
    const onStorage = (event: StorageEvent) => {
      // Se cerro la sesion en otra pestana del mismo navegador.
      if (event.key === 'brotar_access_token' && !event.newValue) closeSession(null);
    };
    window.addEventListener('storage', onStorage);
    return () => {
      ACTIVITY_EVENTS.forEach((name) => window.removeEventListener(name, markActivity));
      window.clearInterval(timer);
      window.removeEventListener('storage', onStorage);
    };
  }, [userId]);

  useEffect(() => {
    const onUnauthorized = () => {
      setUser(null);
    };
    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, onUnauthorized);
    return () => {
      window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, onUnauthorized);
    };
  }, []);

  const login = useCallback(async (payload: LoginPayload) => {
    const { user: loggedUser } = await authApi.login(payload);
    setUser(loggedUser);
    return loggedUser;
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const { user: registeredUser } = await authApi.register(payload);
    setUser(registeredUser);
    return registeredUser;
  }, []);

  const refreshUser = useCallback(async () => {
    return hydrateSession();
  }, [hydrateSession]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isBootstrapping,
      login,
      register,
      logout,
      refreshUser,
      homeRoute: user ? homeRouteForRole(user.role) : 'home',
    }),
    [user, isBootstrapping, login, register, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
