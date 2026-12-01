import { Matches, registerDecorator, type ValidationArguments } from 'class-validator';

/**
 * Celular: Bolivia con 8 digitos que empiezan en 6 o 7 (con o sin +591),
 * u otro pais con prefijo internacional (+XX) y 6 a 12 digitos.
 * No acepta el codigo de pais "pegado" sin + ni numeros de mas de 8 digitos
 * para Bolivia (observacion de QA).
 */
export const PHONE_PATTERN = /^(?:(?:\+591[\s-]?)?[67]\d{7}|\+(?!591)\d{1,3}[\s-]?\d{6,12})$/;
export const PHONE_MESSAGE =
  'El celular no es válido. Para Bolivia usa 8 dígitos que empiecen con 6 o 7 (ej. 71234567 o +591 71234567).';

export function IsValidPhone(): PropertyDecorator {
  return Matches(PHONE_PATTERN, { message: PHONE_MESSAGE });
}

const DEPARTMENTS = '(?:LP|CB|SC|OR|PT|TJ|CH|BN|PA)';
/** Aceptan el numero solo o el formato del selector ("CI 1234567 LP", "NIT 123...", "EXT A1234567"). */
const DOCUMENT_PATTERNS: Record<string, { pattern: RegExp; message: string }> = {
  CI: {
    pattern: new RegExp(`^(?:CI\\s+)?\\d{5,10}(?:\\s+${DEPARTMENTS})?$`),
    message: 'El CI solo puede tener números (entre 5 y 10 dígitos), sin letras.',
  },
  NIT: {
    pattern: /^(?:NIT\s+)?\d{7,15}$/,
    message: 'El NIT solo puede tener números (entre 7 y 15 dígitos).',
  },
  PASSPORT: {
    pattern: /^(?:[A-Z]{3,8}(?:-[A-Z]{3,4})?\s+)?[A-Z0-9]{5,15}$/,
    message: 'El pasaporte debe tener entre 5 y 15 letras o números, sin signos.',
  },
  FOREIGN: {
    pattern: /^(?:[A-Z]{3,8}(?:-[A-Z]{3,4})?\s+)?[A-Z0-9]{5,15}$/,
    message: 'El documento extranjero debe tener entre 5 y 15 letras o números, sin signos.',
  },
};

function documentRule(args: ValidationArguments) {
  const type = String((args.object as { documentType?: unknown }).documentType ?? 'CI').toUpperCase();
  return DOCUMENT_PATTERNS[type] ?? DOCUMENT_PATTERNS.CI;
}

/** Valida el numero de documento segun el tipo (documentType) del mismo DTO. */
export function IsValidDocumentId(): PropertyDecorator {
  return (target: object, propertyName: string | symbol) => {
    registerDecorator({
      name: 'isValidDocumentId',
      target: target.constructor,
      propertyName: propertyName as string,
      validator: {
        validate(value: unknown, args: ValidationArguments) {
          if (value === undefined || value === null || value === '') return true;
          return typeof value === 'string' && documentRule(args).pattern.test(value.trim().toUpperCase());
        },
        defaultMessage(args: ValidationArguments) {
          return documentRule(args).message;
        },
      },
    });
  };
}
