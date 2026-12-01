import { credentialVersion } from '../config/credential-version';
import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { User } from '../../domain/entities/user.entity';
import { ActiveSessionRegistry, jwtExpiresInSeconds } from '../session/active-session.registry';
import {
  AuthTokens,
  TokenPayload,
  TokenServicePort,
} from '../../application/ports/token-service.port';

@Injectable()
export class JwtTokenService implements TokenServicePort {
  constructor(
    private readonly jwtService: JwtService,
    private readonly sessions: ActiveSessionRegistry,
  ) {}

  public async generateTokens(user: User): Promise<AuthTokens> {
    const payload: TokenPayload = {
      sub: user.getId(),
      credentialVersion: credentialVersion(user.getPasswordHash()),
      sid: this.sessions.start(user.getId()),
      email: user.getEmail(),
      role: user.getRole().getValue(),
      kycStatus: user.getKycStatus().getValue(),
      tv: user.getTokenVersion(),
    };

    const accessToken = await this.jwtService.signAsync(payload, {
      expiresIn: jwtExpiresInSeconds(),
    });

    return {
      accessToken,
    };
  }

  public async verifyToken(token: string): Promise<TokenPayload> {
    return this.jwtService.verifyAsync<TokenPayload>(token);
  }
}
