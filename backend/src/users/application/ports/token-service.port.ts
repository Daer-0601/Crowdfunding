import { User } from '../../domain/entities/user.entity';

export const TOKEN_SERVICE_PORT = Symbol('TOKEN_SERVICE_PORT');

export interface AuthTokens {
  accessToken: string;
}

export interface TokenPayload {
  credentialVersion?: string;
  /** Id de la sesion activa: un login nuevo en otro navegador lo reemplaza. */
  sid?: string;
  sub: string;
  email: string;
  role: string;
  kycStatus: string;
  /** Token generation; must match user_token_version.version. */
  tv?: number;
}

export interface TokenServicePort {
  generateTokens(user: User): Promise<AuthTokens>;
  verifyToken(token: string): Promise<TokenPayload>;
}
