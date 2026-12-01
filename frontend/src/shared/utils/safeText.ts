/**
 * Misma regla que el backend (backend/src/shared/validation/safe-text.ts):
 * letras, numeros, espacios y la puntuacion normal de un texto en espanol.
 * Rechaza < > { } [ ] \ | ^ ~ ` = * $ y textos sin letras.
 */
export const SAFE_TEXT_PATTERN = /^(?:[\p{L}\p{M}\p{N}\s.,;:¡!¿?()\-–—…"'“”‘’/%°+&#@\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}]|\uFE0F|\u200D)*$/u;
const HAS_LETTERS_PATTERN = /\p{L}.*\p{L}/su;
export const SAFE_TEXT_ALLOWED_SYMBOLS = '. , ; : ¡ ! ¿ ? ( ) - " \' / % ° + & # @';

/** Devuelve el mensaje de error o null si el texto es valido. Textos vacios se validan aparte. */
export function safeTextError(value: string, label: string): string | null {
  const text = value.trim();
  if (!text) return null;
  if (!SAFE_TEXT_PATTERN.test(text)) {
    return `${label} contiene caracteres no permitidos. Usa letras, números y los signos ${SAFE_TEXT_ALLOWED_SYMBOLS}`;
  }
  if (!HAS_LETTERS_PATTERN.test(text)) {
    return `${label} debe contener letras.`;
  }
  return null;
}

/** Celular: Bolivia 8 digitos que empiezan en 6 o 7 (con o sin +591) u otro pais con +XX y 6-12 digitos. */
export const PHONE_PATTERN = /^(?:(?:\+591[\s-]?)?[67]\d{7}|\+(?!591)\d{1,3}[\s-]?\d{6,12})$/;
export const PHONE_ERROR =
  'El celular no es válido. Para Bolivia usa 8 dígitos que empiecen con 6 o 7 (ej. 71234567 o +591 71234567).';

export function phoneError(value: string): string | null {
  const text = value.trim();
  if (!text) return null;
  return PHONE_PATTERN.test(text) ? null : PHONE_ERROR;
}
