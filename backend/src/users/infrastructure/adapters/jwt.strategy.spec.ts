import { credentialVersion } from '../config/credential-version';
import { jest } from '@jest/globals';
import { UnauthorizedException } from '@nestjs/common';
import { JwtStrategy } from './jwt.strategy';
import type { UserRepositoryPort } from '../../application/ports/user.repository.port';
import { ActiveSessionRegistry } from '../session/active-session.registry';

describe('JwtStrategy current account state', () => {
  beforeEach(() => { process.env.JWT_SECRET ||= 'test-only-signing-key-for-unit-tests'; });
  const payload = { sub: '22222222-2222-4222-8222-222222222222', email: 'old@example.test', role: 'admin', kycStatus: 'verified' };
  it.each([null, { isActive: () => false }])('rejects a missing or inactive account', async (user) => {
    const repository = { findById: jest.fn().mockResolvedValue(user) };
    const strategy = new JwtStrategy(repository as unknown as UserRepositoryPort);
    await expect(strategy.validate(payload)).rejects.toBeInstanceOf(UnauthorizedException);
  });
  it('rejects a malformed subject before calling persistence', async () => {
    const repository = { findById: jest.fn() };
    const strategy = new JwtStrategy(repository as unknown as UserRepositoryPort);
    await expect(strategy.validate({ ...payload, sub: 'not-a-uuid' })).rejects.toBeInstanceOf(UnauthorizedException);
    expect(repository.findById).not.toHaveBeenCalled();
  });
  it('uses current role and KYC instead of stale token claims', async () => {
    const user = {
      getPasswordHash: () => 'current-hash', isActive: () => true, getId: () => '22222222-2222-4222-8222-222222222222', getEmail: () => 'current@example.test',
      getRole: () => ({ getValue: () => 'creator' }),
      getKycStatus: () => ({ getValue: () => 'pending' }),
    };
    const repository = { findById: jest.fn().mockResolvedValue(user) };
    const strategy = new JwtStrategy(repository as unknown as UserRepositoryPort);
    await expect(strategy.validate({ ...payload, sid: 'session-a', credentialVersion: credentialVersion('current-hash') })).resolves.toEqual(expect.objectContaining({
      id: '22222222-2222-4222-8222-222222222222', email: 'current@example.test', role: 'creator', kycStatus: 'pending',
    }));
  });
  it('rejects legacy sessions and credentials changed after issue', async () => {
    const user = { isActive: () => true, getPasswordHash: () => 'new-password-hash' };
    const strategy = new JwtStrategy({ findById: async () => user } as unknown as UserRepositoryPort);
    await expect(strategy.validate(payload)).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(strategy.validate({ ...payload, credentialVersion: credentialVersion('old-password-hash') })).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('closes the previous browser session when the user logs in again (QA: sesion en varios navegadores)', async () => {
    const user = {
      getPasswordHash: () => 'current-hash', isActive: () => true, getId: () => payload.sub, getEmail: () => payload.email,
      getRole: () => ({ getValue: () => 'admin' }), getKycStatus: () => ({ getValue: () => 'verified' }),
    };
    const sessions = new ActiveSessionRegistry();
    const strategy = new JwtStrategy({ findById: async () => user } as unknown as UserRepositoryPort, sessions);
    const cv = credentialVersion('current-hash');
    const first = sessions.start(payload.sub);
    await expect(strategy.validate({ ...payload, credentialVersion: cv, sid: first })).resolves.toBeTruthy();
    const second = sessions.start(payload.sub);
    await expect(strategy.validate({ ...payload, credentialVersion: cv, sid: first })).rejects.toThrow('otro navegador');
    await expect(strategy.validate({ ...payload, credentialVersion: cv, sid: second })).resolves.toBeTruthy();
    await expect(strategy.validate({ ...payload, credentialVersion: cv })).rejects.toBeInstanceOf(UnauthorizedException);
  });

});
