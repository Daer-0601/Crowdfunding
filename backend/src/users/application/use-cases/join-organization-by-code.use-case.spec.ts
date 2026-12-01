import { jest } from '@jest/globals';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { JoinOrganizationByCodeUseCase } from './join-organization-by-code.use-case';
import { createOrganizationInvite } from '../utils/organization-invite.util';

const orgId = 'abcdef12-3456-4890-abcd-ef1234567890';
const userId = 'user-1';
const fake = (value: unknown) => value as never;

describe('JoinOrganizationByCodeUseCase signed invitations', () => {
  beforeEach(() => { process.env.JWT_SECRET = 'signed-invitation-test-key'; });

  function setup(existing: unknown = null, address: string | null = null) {
    const findUnique = jest.fn(async () => ({ id: orgId, address }));
    const upsert = jest.fn(async (_args: unknown) => ({}));
    const execute = jest.fn(async () => ({ id: orgId, myRole: 'member' }));
    const useCase = new JoinOrganizationByCodeUseCase(fake({
      organizations: { findUnique },
      organization_members: { findUnique: async () => existing, upsert },
    }), fake({ execute }));
    return { useCase, findUnique, upsert, execute };
  }

  it('joins the exact signed target with an idempotent membership write', async () => {
    const { useCase, findUnique, upsert } = setup();
    const result = await useCase.execute(userId, { code: createOrganizationInvite(orgId) });
    expect(findUnique).toHaveBeenCalledWith({ where: { id: orgId } });
    expect(upsert).toHaveBeenCalledWith({
      where: { organization_id_user_id: { organization_id: orgId, user_id: userId } },
      create: { organization_id: orgId, user_id: userId, role_in_org: 'member' }, update: {},
    });
    expect(result.alreadyMember).toBe(false);
  });

  it('preserves an existing membership role', async () => {
    const { useCase, upsert } = setup({ role_in_org: 'admin' });
    expect((await useCase.execute(userId, { code: createOrganizationInvite(orgId) })).alreadyMember).toBe(true);
    expect(upsert.mock.calls[0][0]).toEqual(expect.objectContaining({ update: {} }));
  });

  it.each(['BROTAR-ABCDEF', 'ABCDEF', orgId, 'NIT-10203040', 'BROTAR-ABCDE', 'BROTAR-ABCDEFX'])(
    'rejects unsigned or truncated input %s before querying storage', async (code) => {
      const { useCase, findUnique, upsert } = setup();
      await expect(useCase.execute(userId, { code })).rejects.toBeInstanceOf(BadRequestException);
      expect(findUnique).not.toHaveBeenCalled();
      expect(upsert).not.toHaveBeenCalled();
    },
  );

  it('rejects an expired invitation', async () => {
    const { useCase, findUnique } = setup();
    const code = createOrganizationInvite(orgId, Date.now() - 8 * 86400000);
    await expect(useCase.execute(userId, { code })).rejects.toBeInstanceOf(BadRequestException);
    expect(findUnique).not.toHaveBeenCalled();
  });

  it('rejects a tampered signature', async () => {
    const { useCase, findUnique } = setup();
    const valid = createOrganizationInvite(orgId);
    const code = valid.slice(0, -1) + (valid.endsWith('A') ? 'B' : 'A');
    await expect(useCase.execute(userId, { code })).rejects.toBeInstanceOf(BadRequestException);
    expect(findUnique).not.toHaveBeenCalled();
  });

  it('rejects a dissolved organization without creating membership', async () => {
    const { useCase, upsert } = setup(null, '{"isDissolved":true}');
    await expect(useCase.execute(userId, { code: createOrganizationInvite(orgId) })).rejects.toBeInstanceOf(NotFoundException);
    expect(upsert).not.toHaveBeenCalled();
  });
});
