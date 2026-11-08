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
 * Safety net: Prisma errors that escape repositories must never reach the
 * client with raw SQL or driver details.
 */
@Catch()
export class PrismaExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(PrismaExceptionFilter.name);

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
