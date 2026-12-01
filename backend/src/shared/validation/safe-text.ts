import { Matches } from 'class-validator';

/**
 * Texto libre "seguro" para novedades, evidencias y actividades.
 *
 * Permite letras (con tildes), numeros, espacios/saltos de linea y la
 * puntuacion normal de un texto en espanol. Rechaza simbolos que no se usan
 * al redactar y que suelen venir de pruebas de inyeccion o de texto basura:
 * < > { } [ ] \ | ^ ~ ` = * $ y caracteres de control. Se permiten emojis (las historias tienen selector de emojis).
 */
export const SAFE_TEXT_PATTERN =
  /^(?:[\p{L}\p{M}\p{N}\s.,;:¡!¿?()\-–—…"'“”‘’/%°+&#@\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}]|\uFE0F|\u200D)*$/u;

/** Al menos dos letras: un texto hecho solo de signos o numeros no es valido. */
export const HAS_LETTERS_PATTERN = /\p{L}.*\p{L}/su;

export const SAFE_TEXT_ALLOWED_SYMBOLS = '. , ; : ¡ ! ¿ ? ( ) - " \' / % ° + & # @';

export function safeTextMessage(label: string): string {
  return `${label} contiene caracteres no permitidos. Usa letras, números y los signos ${SAFE_TEXT_ALLOWED_SYMBOLS}`;
}

export function isSafeText(value: string): boolean {
  return SAFE_TEXT_PATTERN.test(value) && HAS_LETTERS_PATTERN.test(value);
}

/**
 * Decorador para DTO: aplica las dos reglas con mensajes en espanol.
 * Usar solo en campos de texto libre (no en ids, fechas ni URLs).
 */
export function IsSafeText(label: string): PropertyDecorator {
  const charset = Matches(SAFE_TEXT_PATTERN, { message: safeTextMessage(label) });
  const letters = Matches(HAS_LETTERS_PATTERN, { message: `${label} debe contener letras.` });
  return (target: object, propertyKey: string | symbol) => {
    charset(target, propertyKey);
    letters(target, propertyKey);
  };
}
