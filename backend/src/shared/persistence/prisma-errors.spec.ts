import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { mapPrismaPersistenceError, toPersistenceUnavailable } from './prisma-errors';

function known(code: string, meta?: Record<string, unknown>) {
  return new Prisma.PrismaClientKnownRequestError('db error', {
    code,
    clientVersion: 'test',
    meta,
  });
}

describe('mapPrismaPersistenceError', () => {
  it('maps unique violations to ConflictException without leaking SQL', () => {
    const mapped = mapPrismaPersistenceError(
      known('P2002', { target: ['email'] }),
    );
    expect(mapped).toBeInstanceOf(ConflictException);
    expect((mapped as ConflictException).message).not.toMatch(/SELECT|INSERT|email/i);
  });

  it('maps the open-dispute unique index to a domain conflict message', () => {
    const mapped = mapPrismaPersistenceError(
      known('P2002', { target: ['contribution_id'] }),
    );
    expect(mapped).toBeInstanceOf(ConflictException);
    expect((mapped as ConflictException).message).toMatch(/caso abierto/i);
  });

  it('maps dispute code collisions separately', () => {
    const mapped = mapPrismaPersistenceError(known('P2002', { target: ['code'] }));
    expect(mapped).toBeInstanceOf(ConflictException);
    expect((mapped as ConflictException).message).toMatch(/codigo/i);
  });

  it('maps missing records to NotFoundException', () => {
    expect(mapPrismaPersistenceError(known('P2025'))).toBeInstanceOf(NotFoundException);
  });

  it('maps foreign-key violations to BadRequestException', () => {
    expect(mapPrismaPersistenceError(known('P2003'))).toBeInstanceOf(BadRequestException);
  });

  it('maps missing tables to ServiceUnavailableException', () => {
    const mapped = mapPrismaPersistenceError(known('P2021', { table: 'disputes' }));
    expect(mapped).toBeInstanceOf(ServiceUnavailableException);
    expect((mapped as ServiceUnavailableException).message).toContain('disputes');
  });

  it('maps unknown Prisma codes to a generic InternalServerErrorException', () => {
    const mapped = mapPrismaPersistenceError(known('P9999'));
    expect(mapped).toBeInstanceOf(InternalServerErrorException);
    expect((mapped as Error).message).not.toMatch(/P9999|db error/);
  });

  it('leaves non-Prisma errors untouched via toPersistenceUnavailable', () => {
    const original = new Error('business');
    expect(toPersistenceUnavailable(original)).toBe(original);
  });
});
