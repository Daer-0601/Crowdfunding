import {
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { ALLOW_WHEN_MUST_CHANGE_PASSWORD_KEY } from '../decorators/allow-when-must-change-password.decorator';
import type { AuthenticatedUser } from '../adapters/jwt.strategy';

/**
 * Authenticates the JWT, then blocks normal API use while mustChangePassword
 * is active — unless the handler is marked AllowWhenMustChangePassword.
 * State comes from JwtStrategy (DB), not from the client or stale claims alone.
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  public async canActivate(context: ExecutionContext): Promise<boolean> {
    const allowed = (await super.canActivate(context)) as boolean;
    if (!allowed) {
      return false;
    }

    const request = context.switchToHttp().getRequest<{ user?: AuthenticatedUser }>();
    const user = request.user;
    if (!user?.mustChangePassword) {
      return true;
    }

    const exempt = this.reflector.getAllAndOverride<boolean>(
      ALLOW_WHEN_MUST_CHANGE_PASSWORD_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (exempt) {
      return true;
    }

    throw new ForbiddenException(
      'Debes cambiar tu contraseña temporal antes de continuar.',
    );
  }
}
