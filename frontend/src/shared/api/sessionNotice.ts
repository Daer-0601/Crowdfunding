/**
 * Mensaje que se muestra en el login cuando la sesion se cerro sola
 * (otro navegador, inactividad o token vencido).
 */
const KEY = 'brotar_session_notice';

export function setSessionNotice(message: string): void {
  try {
    sessionStorage.setItem(KEY, message);
  } catch {
    // Sin sessionStorage (modo privado estricto) simplemente no se muestra.
  }
}

export function takeSessionNotice(): string | null {
  try {
    const message = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    return message;
  } catch {
    return null;
  }
}

/** Lectura sin borrar (para el estado inicial; StrictMode llama dos veces al inicializador). */
export function peekSessionNotice(): string | null {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}
