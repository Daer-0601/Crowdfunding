import { UpdateMyProfileUseCase } from './update-my-profile.use-case';
import { jest } from '@jest/globals';
import { createHash } from 'node:crypto';
import { BadRequestException } from '@nestjs/common';
import { ForgotPasswordUseCase } from './forgot-password.use-case';
import { ResetPasswordUseCase } from './reset-password.use-case';

const fake = (value: unknown) => value as never;
const user = { isActive: () => true, getId: () => 'user-test', getFullName: () => 'Persona Prueba', getEmail: () => 'person@example.invalid' };

describe('Password recovery security', () => {
  it('stores only a hash, sends a one-use link and never changes the existing password on request', async () => {
    const update = jest.fn(); const create = jest.fn<(...args: any[]) => Promise<any>>().mockResolvedValue({ id: 'reset' });
    const dispatch = jest.fn<(...args: any[]) => Promise<any>>().mockResolvedValue(undefined);
    const useCase = new ForgotPasswordUseCase(fake({ findByEmail: async () => user, update }), fake({ password_reset_tokens: { findFirst: async () => null, create } }), fake({ dispatch }));
    await useCase.execute({ email: 'PERSON@example.invalid' });
    const notification = dispatch.mock.calls[0][0];
    const raw = new URLSearchParams(new URL(notification.getPayload().resetUrl).hash.slice(1)).get('token')!;
    expect(raw).toMatch(/^[a-f0-9]{64}$/);
    expect(create.mock.calls[0][0].data.token_hash).toBe(createHash('sha256').update(raw).digest('hex'));
    expect(create.mock.calls[0][0].data.expires_at.getTime() - Date.now()).toBeLessThanOrEqual(900000);
    expect(update).not.toHaveBeenCalled();
    expect(notification.getPayload()).not.toHaveProperty('tempPassword');
  });
  it('uses the same response for unknown users and account cooldown, without sending mail', async () => {
    const dispatch = jest.fn();
    const unknown = new ForgotPasswordUseCase(fake({ findByEmail: async () => null }), fake({}), fake({ dispatch }));
    const recent = new ForgotPasswordUseCase(fake({ findByEmail: async () => user }), fake({ password_reset_tokens: { findFirst: async () => ({ id: 'recent' }) } }), fake({ dispatch }));
    expect(await unknown.execute({ email: 'nobody@example.invalid' })).toEqual(await recent.execute({ email: 'person@example.invalid' }));
    expect(dispatch).not.toHaveBeenCalled();
  });
  it.each([null, { used_at: new Date(), expires_at: new Date(Date.now() + 60000) }, { used_at: null, expires_at: new Date(0) }])('rejects missing, consumed and expired tokens before any update', async reset => {
    const hash = jest.fn(); const transaction = jest.fn();
    const useCase = new ResetPasswordUseCase(fake({ password_reset_tokens: { findUnique: async () => reset }, $transaction: transaction }), fake({ hash }));
    await expect(useCase.execute({ token: 'a'.repeat(64), password: 'ExamplePassword1!' })).rejects.toBeInstanceOf(BadRequestException);
    expect(hash).not.toHaveBeenCalled(); expect(transaction).not.toHaveBeenCalled();
  });
  it('uses compare-and-set to allow only one of two concurrent redemptions', async () => {
    let consumed = false; let changes = 0;
    const reset = { id: 'reset', user_id: 'user-test', used_at: null, expires_at: new Date(Date.now() + 60000) };
    const tx = { password_reset_tokens: { updateMany: async (query: any) => { if (query.where.id) { if (consumed) return { count: 0 }; consumed = true; } return { count: 1 }; } }, users: { updateMany: async () => { changes++; return { count: 1 }; } } };
    const db = { password_reset_tokens: { findUnique: async () => reset }, $transaction: (fn: any) => fn(tx) };
    const useCase = new ResetPasswordUseCase(fake(db), fake({ hash: async () => 'hashed-example' }));
    const result = await Promise.allSettled([1, 2].map(() => useCase.execute({ token: 'a'.repeat(64), password: 'ExamplePassword1!' })));
    expect(result.filter(r => r.status === 'fulfilled')).toHaveLength(1); expect(changes).toBe(1);
  });
  it('invalidates pending recovery links in the same transaction as an authenticated password change', async () => {
    const invalidate = jest.fn<(...args: any[]) => Promise<any>>().mockResolvedValue({ count: 1 });
    const update = jest.fn<(...args: any[]) => Promise<any>>().mockResolvedValue({});
    const tx = { users: { update }, password_reset_tokens: { updateMany: invalidate } };
    const db = { users: { findUnique: async () => ({ password_hash: 'previous-fixture-hash' }) }, $transaction: (fn: any) => fn(tx) };
    const uc = new UpdateMyProfileUseCase(fake(db), fake({ executeForOwner: async () => ({ id: 'user-test' }) }), fake({ compare: async () => true, hash: async () => 'replacement-fixture-hash' }));
    await uc.execute('user-test', { currentPassword: 'PreviousFixture1!', newPassword: 'ReplacementFixture1!' });
    expect(update).toHaveBeenCalledWith({ where: { id: 'user-test' }, data: { password_hash: 'replacement-fixture-hash' } });
    expect(invalidate).toHaveBeenCalledWith(expect.objectContaining({ where: { user_id: 'user-test', used_at: null } }));
  });

});
