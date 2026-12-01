import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';

const PERMISSION_DENIED = /permission denied for (?:table|relation|sequence)\s+"?(\w+)"?/i;
const MISSING_RELATION = /relation\s+"?(?:public\.)?(\w+)"?\s+does not exist/i;

function errorMeta(error: unknown): Record<string, unknown> {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return (error.meta ?? {}) as Record<string, unknown>;
  }
  return {};
}

function targetFields(meta: Record<string, unknown>): string[] {
  const target = meta.target;
  if (Array.isArray(target)) {
    return target.map(String);
  }
  if (typeof target === 'string') {
    return [target];
  }
  return [];
}

/**
 * Turns a missing table or missing grants into a 503 that names the table, so
 * the API never answers as if the data were simply empty. Other errors are
 * returned unchanged for the caller to rethrow. Model queries report a missing
 * table as P2021; raw queries surface the PostgreSQL code in the message.
 */
export function toPersistenceUnavailable(error: unknown): unknown {
  const mapped = mapPrismaPersistenceError(error);
  return mapped ?? error;
}

/**
 * Maps common Prisma failures to safe HTTP exceptions without leaking SQL,
 * schema details or driver internals. Returns null when the error is not a
 * known Prisma persistence problem (caller may rethrow as-is if already HTTP).
 */
export function mapPrismaPersistenceError(error: unknown): Error | null {
  const meta = errorMeta(error);
  const message = error instanceof Error ? error.message : '';

  const missing =
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2021'
      ? String(meta.table ?? 'requerida')
      : MISSING_RELATION.exec(message)?.[1];
  if (missing) {
    return new ServiceUnavailableException(
      `La tabla ${missing} no existe en la base de datos. El DB Master debe aplicar el SQL pendiente.`,
    );
  }

  const denied = PERMISSION_DENIED.exec(message)?.[1];
  if (denied || meta.code === '42501') {
    return new ServiceUnavailableException(
      `El usuario de base de datos no tiene permisos sobre la tabla ${denied ?? 'requerida'}. Debe concederlos su propietario.`,
    );
  }

  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) {
    if (
      error instanceof Prisma.PrismaClientInitializationError ||
      error instanceof Prisma.PrismaClientRustPanicError
    ) {
      return new ServiceUnavailableException(
        'El servicio de datos no está disponible temporalmente. Intenta de nuevo más tarde.',
      );
    }
    return null;
  }

  switch (error.code) {
    case 'P2002': {
      const fields = targetFields(meta);
      const joined = fields.join(',');
      if (fields.includes('code') || joined.includes('disputes_code')) {
        return new ConflictException('El codigo de disputa ya existe');
      }
      if (
        fields.includes('contribution_id') ||
        joined.includes('uq_disputes_one_open_per_contribution')
      ) {
        return new ConflictException(
          'Ya tienes un caso abierto para este aporte. Espera la respuesta del equipo.',
        );
      }
      return new ConflictException(
        'El registro ya existe o viola una restricción de unicidad.',
      );
    }
    case 'P2025':
      return new NotFoundException('El registro solicitado no existe.');
    case 'P2003':
      return new BadRequestException(
        'La operación viola una referencia a otro registro. Revisa los datos enviados.',
      );
    case 'P2014':
      return new BadRequestException(
        'La operación viola una relación requerida entre registros.',
      );
    case 'P2000':
      return new BadRequestException('Uno de los valores enviados es demasiado largo.');
    default:
      return new InternalServerErrorException(
        'No se pudo completar la operación de persistencia.',
      );
  }
}
