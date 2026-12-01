import { jest } from '@jest/globals';
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { UpdateOrganizationMemberUseCase } from './update-organization-member.use-case';
import type { UpdateMemberRoleDto } from '../dto/organization.dto';

describe('UpdateOrganizationMemberUseCase.updateRole', () => {
  const orgId = 'org-1';
  const ownerId = 'user-owner';
  const adminId = 'user-admin';
  const memberId = 'user-member';
  const outsiderId = 'user-outsider';

  const membership = (userId: string, role_in_org: string) => ({
    organization_id: orgId,
    user_id: userId,
    role_in_org,
  });

  const orgResponse = { id: orgId, members: [] };

  let findUnique: jest.Mock;
  let updateMany: jest.Mock;
  let getOrganizationById: { execute: jest.Mock };
  let useCase: UpdateOrganizationMemberUseCase;

  beforeEach(() => {
    findUnique = jest.fn();
    updateMany = jest.fn().mockResolvedValue({ count: 1 });
    getOrganizationById = { execute: jest.fn().mockResolvedValue(orgResponse) };
    const prisma = {
      organization_members: { findUnique, updateMany },
    };
    useCase = new UpdateOrganizationMemberUseCase(
      prisma as never,
      getOrganizationById as never,
    );
  });

  const stubCallerAndTarget = (callerRole: string, targetRole = 'member') => {
    findUnique
      .mockResolvedValueOnce(membership(ownerId, callerRole))
      .mockResolvedValueOnce(membership(memberId, targetRole));
  };

  it.each(['admin', 'creator', 'member', 'collaborator'] as const)(
    'allows assigning %s when the caller is the owner',
    async (role) => {
      stubCallerAndTarget('owner');
      const dto = { role } as UpdateMemberRoleDto;

      await expect(useCase.updateRole(ownerId, orgId, memberId, dto)).resolves.toBe(orgResponse);
      expect(updateMany).toHaveBeenCalledWith({
        where: { organization_id: orgId, user_id: memberId },
        data: { role_in_org: role },
      });
      expect(getOrganizationById.execute).toHaveBeenCalledWith(orgId, ownerId);
    },
  );

  it('allows an admin to assign member', async () => {
    findUnique
      .mockResolvedValueOnce(membership(adminId, 'admin'))
      .mockResolvedValueOnce(membership(memberId, 'collaborator'));

    await expect(
      useCase.updateRole(adminId, orgId, memberId, { role: 'member' }),
    ).resolves.toBe(orgResponse);
    expect(updateMany).toHaveBeenCalled();
  });

  it('rejects assigning owner even if the DTO validation were bypassed', async () => {
    const dto = { role: 'owner' } as unknown as UpdateMemberRoleDto;

    await expect(useCase.updateRole(ownerId, orgId, memberId, dto)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(findUnique).not.toHaveBeenCalled();
    expect(updateMany).not.toHaveBeenCalled();
  });

  it('rejects an unknown role in the use case', async () => {
    const dto = { role: 'superadmin' } as unknown as UpdateMemberRoleDto;

    await expect(useCase.updateRole(ownerId, orgId, memberId, dto)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(updateMany).not.toHaveBeenCalled();
  });

  it('rejects a caller who is only a member', async () => {
    findUnique.mockResolvedValueOnce(membership(memberId, 'member'));

    await expect(
      useCase.updateRole(memberId, orgId, outsiderId, { role: 'admin' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(updateMany).not.toHaveBeenCalled();
  });

  it('rejects a caller with no membership', async () => {
    findUnique.mockResolvedValueOnce(null);

    await expect(
      useCase.updateRole(outsiderId, orgId, memberId, { role: 'admin' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(updateMany).not.toHaveBeenCalled();
  });

  it('rejects changing the current owner role', async () => {
    findUnique
      .mockResolvedValueOnce(membership(adminId, 'admin'))
      .mockResolvedValueOnce(membership(ownerId, 'owner'));

    await expect(
      useCase.updateRole(adminId, orgId, ownerId, { role: 'member' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(updateMany).not.toHaveBeenCalled();
  });

  it('rejects when the target is not a member', async () => {
    findUnique.mockResolvedValueOnce(membership(ownerId, 'owner')).mockResolvedValueOnce(null);

    await expect(
      useCase.updateRole(ownerId, orgId, outsiderId, { role: 'member' }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(updateMany).not.toHaveBeenCalled();
  });
});

describe('UpdateOrganizationMemberUseCase.removeMember self-leave', () => {
  it('returns a redacted payload without member emails after leaving', async () => {
    const orgId = 'org-1';
    const memberId = 'user-member';
    const findUnique = jest
      .fn()
      .mockResolvedValueOnce({
        organization_id: orgId,
        user_id: memberId,
        role_in_org: 'member',
      })
      .mockResolvedValueOnce({
        organization_id: orgId,
        user_id: memberId,
        role_in_org: 'member',
      });
    const deleteMany = jest.fn().mockResolvedValue({ count: 1 });
    const findOrg = jest.fn().mockResolvedValue({
      id: orgId,
      legal_name: 'Eco',
      tax_id: 'NIT-1',
      address: null,
      created_at: new Date('2026-01-01T00:00:00.000Z'),
    });
    const getOrganizationById = { execute: jest.fn() };
    const useCase = new UpdateOrganizationMemberUseCase(
      {
        organization_members: { findUnique, deleteMany },
        organizations: { findUnique: findOrg },
      } as never,
      getOrganizationById as never,
    );

    const result = await useCase.removeMember(memberId, orgId, memberId);

    expect(result.members).toEqual([]);
    expect(result.inviteCode).toBe('');
    expect(getOrganizationById.execute).not.toHaveBeenCalled();
  });
});
