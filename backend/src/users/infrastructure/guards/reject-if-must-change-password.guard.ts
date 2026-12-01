import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import type { AuthenticatedUser } from '../adapters/jwt.strategy';
import { assertPasswordChangeAllowsAccess } from './password-change-access';

/**
 * Tras OptionalJwtAuthGuard: si hay usuario autenticado con
 * mustChangePassword, bloquea con 403. Sin Bearer (user nulo) deja pasar
 * el acceso anonimo del endpoint.
 */
@Injectable()
export class RejectIfMustChangePasswordGuard implements CanActivate {
  public canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{ user?: AuthenticatedUser | null }>();
    const user = request.user;
    if (!user) {
      return true;
    }
    assertPasswordChangeAllowsAccess(user, false);
    return true;
  }
}
