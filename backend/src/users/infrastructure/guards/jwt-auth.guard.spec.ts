import { jest } from '@jest/globals';
import { ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtAuthGuard } from './jwt-auth.guard';
import { ALLOW_WHEN_MUST_CHANGE_PASSWORD_KEY } from '../decorators/allow-when-must-change-password.decorator';

describe('JwtAuthGuard mustChangePassword enforcement', () => {
  const parentProto = Object.getPrototypeOf(JwtAuthGuard.prototype) as {
    canActivate: (context: unknown) => boolean | Promise<boolean>;
  };

  function contextWithUser(user: unknown) {
    return {
      switchToHttp: () => ({
        getRequest: () => ({ user }),
      }),
      getHandler: () => ({}),
      getClass: () => ({}),
    };
  }

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('allows requests when mustChangePassword is false', async () => {
    const reflector = {
      getAllAndOverride: jest.fn(),
    } as unknown as Reflector;
    const guard = new JwtAuthGuard(reflector);
    jest.spyOn(parentProto, 'canActivate').mockResolvedValue(true);

    await expect(
      guard.canActivate(contextWithUser({ mustChangePassword: false }) as never),
    ).resolves.toBe(true);
    expect(reflector.getAllAndOverride).not.toHaveBeenCalled();
  });

  it('rejects private operations when mustChangePassword is true', async () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(false),
    } as unknown as Reflector;
    const guard = new JwtAuthGuard(reflector);
    jest.spyOn(parentProto, 'canActivate').mockResolvedValue(true);

    await expect(
      guard.canActivate(contextWithUser({ mustChangePassword: true }) as never),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(reflector.getAllAndOverride).toHaveBeenCalledWith(
      ALLOW_WHEN_MUST_CHANGE_PASSWORD_KEY,
      expect.any(Array),
    );
  });

  it('allows decorated endpoints while mustChangePassword is true', async () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(true),
    } as unknown as Reflector;
    const guard = new JwtAuthGuard(reflector);
    jest.spyOn(parentProto, 'canActivate').mockResolvedValue(true);

    await expect(
      guard.canActivate(contextWithUser({ mustChangePassword: true }) as never),
    ).resolves.toBe(true);
  });

  it('returns false when authentication fails', async () => {
    const reflector = {
      getAllAndOverride: jest.fn(),
    } as unknown as Reflector;
    const guard = new JwtAuthGuard(reflector);
    jest.spyOn(parentProto, 'canActivate').mockResolvedValue(false);

    await expect(
      guard.canActivate(contextWithUser(undefined) as never),
    ).resolves.toBe(false);
  });
});
