import {
  Catch,
  ExceptionFilter,
  ArgumentsHost,
  HttpException,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import { mapPrismaPersistenceError } from '../persistence/prisma-errors';

/**
 * Red de seguridad HTTP: no deja salir SQL ni detalles de Prisma,
 * y tambien cubre errores no Prisma con un 500 generico.
 * El nombre historico PrismaExceptionFilter se conserva como alias.
 */
@Catch()
export class HttpSafetyExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpSafetyExceptionFilter.name);

  public catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      response.status(status).json(exception.getResponse());
      return;
    }

    const mapped = mapPrismaPersistenceError(exception);
    if (mapped instanceof HttpException) {
      this.logger.warn(`Prisma error mapped to HTTP ${mapped.getStatus()}`);
      response.status(mapped.getStatus()).json(mapped.getResponse());
      return;
    }

    this.logger.error(
      'Unhandled error',
      exception instanceof Error ? exception.stack : String(exception),
    );
    response.status(500).json({
      statusCode: 500,
      message: 'Error interno del servidor',
      error: 'Internal Server Error',
    });
  }
}

/** @deprecated Usar HttpSafetyExceptionFilter. */
export const PrismaExceptionFilter = HttpSafetyExceptionFilter;
