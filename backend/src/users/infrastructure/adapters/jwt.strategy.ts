import { credentialVersion } from '../config/credential-version';
import { isUUID } from 'class-validator';
import { getJwtSecret } from '../config/jwt.config';
import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UserDtoMapper } from '../../application/mappers/user-dto.mapper';
import type { OwnerUserResponseDto } from '../../application/dto/user-response.dto';
import { TokenPayload } from '../../application/ports/token-service.port';
import { USER_REPOSITORY_PORT } from '../../application/ports/user.repository.port';
import type { UserRepositoryPort } from '../../application/ports/user.repository.port';
import { ActiveSessionRegistry } from '../session/active-session.registry';

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: string;
  kycStatus: string;
  /** Id de la sesion del token (para cerrar sesion). */
  sessionId: string;
  mustChangePassword: boolean;
  getOwnerProfile: () => OwnerUserResponseDto;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    @Inject(USER_REPOSITORY_PORT) private readonly userRepository: UserRepositoryPort,
    private readonly sessions: ActiveSessionRegistry = new ActiveSessionRegistry(),
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: getJwtSecret(),
    });
  }

  async validate(payload: TokenPayload): Promise<AuthenticatedUser> {
    if (!payload || typeof payload.sub !== 'string' || !isUUID(payload.sub)) {
      throw new UnauthorizedException('Token inválido o expirado.');
    }
    const user = await this.userRepository.findById(payload.sub);
    if (!user || !user.isActive()) {
      throw new UnauthorizedException('La cuenta no está disponible.');
    }
    if (payload.credentialVersion !== credentialVersion(user.getPasswordHash())) {
      throw new UnauthorizedException('La sesión ha vencido. Inicia sesión nuevamente.');
    }
    if (!payload.sid) {
      throw new UnauthorizedException('La sesión ha vencido. Inicia sesión nuevamente.');
    }
    const tokenVersion = payload.tv ?? 0;
    if (tokenVersion !== user.getTokenVersion()) {
      throw new UnauthorizedException('Token inválido o expirado.');
    }
    const session = this.sessions.touch(user.getId(), payload.sid);
    if (session === 'replaced') {
      throw new UnauthorizedException(
        'Tu sesión se cerró porque iniciaste sesión en otro navegador o dispositivo.',
      );
    }
    if (session === 'idle') {
      throw new UnauthorizedException('Tu sesión se cerró por inactividad. Inicia sesión nuevamente.');
    }
    if (session === 'ended') {
      throw new UnauthorizedException('La sesión se cerró. Inicia sesión nuevamente.');
    }
    return {
      sessionId: payload.sid,
      // Reuse only this request's verified snapshot; no cross-request cache.
      getOwnerProfile: () => UserDtoMapper.toOwnerResponseDto(user),
      id: user.getId(),
      email: user.getEmail(),
      role: user.getRole().getValue(),
      kycStatus: user.getKycStatus().getValue(),
      mustChangePassword: user.getMustChangePassword(),
    };
  }
}
