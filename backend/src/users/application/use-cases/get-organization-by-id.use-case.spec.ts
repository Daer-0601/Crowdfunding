import { jest } from '@jest/globals';
import { NotFoundException } from '@nestjs/common';
import { GetOrganizationByIdUseCase } from './get-organization-by-id.use-case';

describe('GetOrganizationByIdUseCase', () => {
  const orgId = 'abcdef12-3456-7890-abcd-ef1234567890';
  const memberId = 'user-member';
  const outsiderId = 'user-outsider';

  const orgRecord = {
    id: orgId,
    legal_name: 'Eco Humedal',
    tax_id: 'NIT-1',
    address: 'Calle 1',
    created_at: new Date('2026-01-01T00:00:00.000Z'),
    organization_members: [
      {
        user_id: memberId,
        role_in_org: 'member',
        created_at: new Date('2026-01-02T00:00:00.000Z'),
        users: {
          id: memberId,
          full_name: 'Miembro',
          email: 'member@example.test',
          avatar_url: null,
        },
      },
    ],
    campaigns: [{ id: 'camp-1' }],
  };

  let findUnique: jest.Mock;
  let useCase: GetOrganizationByIdUseCase;

  beforeEach(() => {
    findUnique = jest.fn().mockResolvedValue(orgRecord);
    useCase = new GetOrganizationByIdUseCase({
      organizations: { findUnique },
    } as never);
  });

  it('returns private details for an authenticated member', async () => {
    const result = await useCase.execute(orgId, memberId);

    expect(result.legalName).toBe('Eco Humedal');
    expect(result.inviteCode).toBe('BROTAR-ABCDEF');
    expect(result.members).toEqual([
      expect.objectContaining({
        userId: memberId,
        email: 'member@example.test',
      }),
    ]);
    expect(result.myRole).toBe('member');
  });

  it('returns NotFound for an authenticated user who is not a member', async () => {
    await expect(useCase.execute(orgId, outsiderId)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('returns NotFound when no authenticated user id is provided', async () => {
    await expect(useCase.execute(orgId)).rejects.toBeInstanceOf(NotFoundException);
    expect(findUnique).not.toHaveBeenCalled();
  });

  it('returns NotFound when the organization does not exist', async () => {
    findUnique.mockResolvedValueOnce(null);
    await expect(useCase.execute(orgId, memberId)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('does not reveal member emails to outsiders (same 404 as missing org)', async () => {
    await expect(useCase.execute(orgId, outsiderId)).rejects.toThrow('Organización no encontrada');
  });
});
