import { ActiveSessionRegistry } from '../session/active-session.registry';
import { JwtService } from '@nestjs/jwt';
import { JwtTokenService } from './jwt-token.service';
import { User } from '../../domain/entities/user.entity';

describe('JwtTokenService', () => {
  const secret = 'jwt-token-service-test-secret';

  beforeEach(() => {
    process.env.JWT_SECRET = secret;
  });

  it('embeds the current tokenVersion as tv in the access token', async () => {
    const jwt = new JwtService({ secret });
    const service = new JwtTokenService(jwt, new ActiveSessionRegistry());
    const user = User.create({
      id: '33333333-3333-4333-8333-333333333333',
      email: 'token@example.test',
      passwordHash: 'hash',
      fullName: 'Token User',
      tokenVersion: 4,
    });

    const { accessToken } = await service.generateTokens(user);
    const payload = await jwt.verifyAsync<{
      sub: string;
      tv: number;
      email: string;
    }>(accessToken);

    expect(payload.sub).toBe(user.getId());
    expect(payload.tv).toBe(4);
    expect(payload.email).toBe('token@example.test');
  });
});
