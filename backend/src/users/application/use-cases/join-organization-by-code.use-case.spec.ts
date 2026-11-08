import { jest } from '@jest/globals';
import { NotFoundException } from '@nestjs/common';
import {
  JoinOrganizationByCodeUseCase,
  normalizeInviteInput,
  organizationMatchesInviteCode,
} from './join-organization-by-code.use-case';

describe('organizationMatchesInviteCode (exact match)', () => {
  const org = {
    id: 'abcdef12-3456-7890-abcd-ef1234567890',
    tax_id: 'NIT-10203040',
  };

  it('accepts the exact BROTAR-XXXXXX invite code', () => {
    expect(
      organizationMatchesInviteCode(org, normalizeInviteInput('BROTAR-ABCDEF')),
    ).toBe(true);
  });

  it('accepts the bare six-character token', () => {
    expect(organizationMatchesInviteCode(org, normalizeInviteInput('abcdef'))).toBe(true);
  });

  it('accepts the exact organization UUID (compact)', () => {
    expect(
      organizationMatchesInviteCode(
        org,
        normalizeInviteInput('abcdef12-3456-7890-abcd-ef1234567890'),
      ),
    ).toBe(true);
  });

  it('accepts the exact tax id', () => {
    expect(organizationMatchesInviteCode(org, normalizeInviteInput('NIT-10203040'))).toBe(true);
  });

  it('rejects a truncated token', () => {
    expect(organizationMatchesInviteCode(org, normalizeInviteInput('BROTAR-ABCDE'))).toBe(false);
    expect(organizationMatchesInviteCode(org, normalizeInviteInput('ABCDE'))).toBe(false);
  });

  it('rejects a correct prefix with extra characters', () => {
    expect(
      organizationMatchesInviteCode(org, normalizeInviteInput('BROTAR-ABCDEFX')),
    ).toBe(false);
    expect(organizationMatchesInviteCode(org, normalizeInviteInput('ABCDEF12'))).toBe(false);
  });

  it('rejects an unrelated code', () => {
    expect(organizationMatchesInviteCode(org, normalizeInviteInput('BROTAR-999999'))).toBe(false);
  });

  it('rejects a UUID prefix that is not the full id', () => {
    expect(
      organizationMatchesInviteCode(org, normalizeInviteInput('abcdef12-3456')),
    ).toBe(false);
  });
});

describe('JoinOrganizationByCodeUseCase', () => {
  const userId = 'user-1';
  const orgRecord = {
    id: 'abcdef12-3456-7890-abcd-ef1234567890',
    legal_name: 'Eco Humedal',
    tax_id: 'NIT-10203040',
    address: null,
    created_at: new Date('2026-01-01T00:00:00.000Z'),
    organization_members: [],
    campaigns: [{ id: 'camp-1' }],
  };

  let findManyOrgs: jest.Mock;
  let createMember: jest.Mock;
  let findManyMembers: jest.Mock;
  let useCase: JoinOrganizationByCodeUseCase;

  beforeEach(() => {
    findManyOrgs = jest.fn().mockResolvedValue([orgRecord]);
    createMember = jest.fn().mockResolvedValue({});
    findManyMembers = jest.fn().mockResolvedValue([
      {
        role_in_org: 'member',
        created_at: new Date('2026-01-02T00:00:00.000Z'),
        users: {
          id: userId,
          full_name: 'Patrocinador',
          email: 'sponsor@example.test',
          avatar_url: null,
        },
      },
    ]);
    const prisma = {
      organizations: { findMany: findManyOrgs },
      organization_members: { create: createMember, findMany: findManyMembers },
    };
    useCase = new JoinOrganizationByCodeUseCase(prisma as never);
  });

  it('joins with an exact invite code', async () => {
    const result = await useCase.execute(userId, { code: 'BROTAR-ABCDEF' });

    expect(createMember).toHaveBeenCalledWith({
      data: {
        organization_id: orgRecord.id,
        user_id: userId,
        role_in_org: 'member',
      },
    });
    expect(result.id).toBe(orgRecord.id);
    expect(result.inviteCode).toBe('BROTAR-ABCDEF');
    expect(result.alreadyMember).toBe(false);
  });

  it('rejects an incorrect code', async () => {
    await expect(useCase.execute(userId, { code: 'BROTAR-000000' })).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(createMember).not.toHaveBeenCalled();
  });

  it('rejects a truncated code', async () => {
    await expect(useCase.execute(userId, { code: 'BROTAR-ABCDE' })).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('rejects a prefix with trailing characters', async () => {
    await expect(useCase.execute(userId, { code: 'BROTAR-ABCDEFX' })).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  // No invite expiry / revocation model exists in schema or use cases yet.
  it.todo('rejects an expired invite code when expiry is implemented');
  it.todo('rejects a revoked invite code when revocation is implemented');
});
