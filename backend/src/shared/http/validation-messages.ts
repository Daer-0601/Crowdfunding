import { BadRequestException } from '@nestjs/common';
import type { ValidationError } from 'class-validator';

/**
 * Traduce al espanol los mensajes por defecto de class-validator.
 *
 * Los DTO que ya tienen mensaje propio no se tocan. Solo se cambian los
 * mensajes por defecto en ingles (por ejemplo "body must be shorter than or
 * equal to 2000 characters"), que el usuario veia como un error del servidor.
 */
const FIELD_LABELS: Record<string, string> = {
  body: 'mensaje',
  title: 'título',
  description: 'descripción',
  reason: 'motivo',
  note: 'nota',
  notes: 'notas',
  resolution: 'nota de resolución',
  rejectionReason: 'motivo de rechazo',
  supporterMessage: 'mensaje para el creador',
  fullName: 'nombre completo',
  phone: 'teléfono',
  documentId: 'número de documento',
  documentType: 'tipo de documento',
  organizationName: 'nombre de la organización',
  email: 'correo electrónico',
  password: 'contraseña',
  newPassword: 'nueva contraseña',
  currentPassword: 'contraseña actual',
  search: 'búsqueda',
  page: 'página',
  limit: 'cantidad por página',
  status: 'estado',
  decision: 'decisión',
  amount: 'monto',
};

function labelFor(property: string): string {
  return FIELD_LABELS[property] ?? property;
}

function translate(constraint: string, message: string, property: string): string {
  // Mensajes propios (ya en espanol) se respetan.
  const isDefault =
    message.startsWith(`${property} `) ||
    message.startsWith(`property ${property} `) ||
    message.startsWith('each value in ');
  if (!isDefault) return message;

  const field = `"${labelFor(property)}"`;
  const number = /(-?\d+(?:\.\d+)?)/.exec(message)?.[1];
  switch (constraint) {
    case 'maxLength':
      return `El campo ${field} no puede superar ${number} caracteres.`;
    case 'minLength':
      return `El campo ${field} debe tener al menos ${number} caracteres.`;
    case 'isString':
      return `El campo ${field} debe ser texto.`;
    case 'isNotEmpty':
    case 'isDefined':
      return `El campo ${field} es obligatorio.`;
    case 'isIn':
    case 'isEnum':
      return `El valor del campo ${field} no es válido.`;
    case 'isInt':
    case 'isNumber':
    case 'isNumberString':
      return `El campo ${field} debe ser un número.`;
    case 'min':
      return `El campo ${field} no puede ser menor que ${number}.`;
    case 'max':
      return `El campo ${field} no puede ser mayor que ${number}.`;
    case 'isPositive':
      return `El campo ${field} debe ser mayor a 0.`;
    case 'isEmail':
      return 'El correo electrónico no es válido.';
    case 'isUuid':
      return `El campo ${field} no tiene un identificador válido.`;
    case 'isBoolean':
      return `El campo ${field} debe ser verdadero o falso.`;
    case 'isArray':
      return `El campo ${field} debe ser una lista.`;
    case 'arrayMaxSize':
      return `El campo ${field} no puede tener más de ${number} elementos.`;
    case 'whitelistValidation':
      return `El campo "${property}" no está permitido.`;
    default:
      return `El campo ${field} no es válido.`;
  }
}

export function collectValidationMessages(errors: ValidationError[], parent = ''): string[] {
  const messages: string[] = [];
  for (const error of errors) {
    for (const [constraint, message] of Object.entries(error.constraints ?? {})) {
      messages.push(translate(constraint, message, error.property));
    }
    if (error.children?.length) {
      messages.push(...collectValidationMessages(error.children, `${parent}${error.property}.`));
    }
  }
  return messages;
}

/** Misma forma de respuesta que el ValidationPipe de Nest, pero en espanol. */
export function spanishValidationExceptionFactory(errors: ValidationError[]): BadRequestException {
  return new BadRequestException({
    statusCode: 400,
    error: 'Bad Request',
    message: collectValidationMessages(errors),
  });
}
