import { ForbiddenException } from '@nestjs/common';
import { RejectIfMustChangePasswordGuard } from './reject-if-must-change-password.guard';

describe('RejectIfMustChangePasswordGuard', () => {
  const guard = new RejectIfMustChangePasswordGuard();

  function contextWithUser(user: unknown) {
    return {
      switchToHttp: () => ({
        getRequest: () => ({ user }),
      }),
    };
  }

  it('permite acceso anonimo sin Bearer (user nulo)', () => {
    expect(guard.canActivate(contextWithUser(null) as never)).toBe(true);
    expect(guard.canActivate(contextWithUser(undefined) as never)).toBe(true);
  });

  it('permite JWT valido con mustChangePassword=false', () => {
    expect(
      guard.canActivate(contextWithUser({ mustChangePassword: false }) as never),
    ).toBe(true);
  });

  it('responde 403 con JWT valido y mustChangePassword=true', () => {
    expect(() =>
      guard.canActivate(contextWithUser({ mustChangePassword: true }) as never),
    ).toThrow(ForbiddenException);
  });
});
