import { createOrganizationInvite } from '../utils/organization-invite.util';
import { jest } from '@jest/globals';
import { ForbiddenException, BadRequestException, NotFoundException } from '@nestjs/common';
import { validate } from 'class-validator';
import { GetOrganizationByIdUseCase } from './get-organization-by-id.use-case';
import { UpdateOrganizationMemberUseCase } from './update-organization-member.use-case';
import { JoinOrganizationByCodeUseCase } from './join-organization-by-code.use-case';
import { UpdateMemberRoleDto } from '../dto/organization.dto';
const fake = (value: unknown) => value as never;
const org = { id: '12345678-1234-4234-8234-123456789abc', address: null, organization_members: [], campaigns: [] };
describe('Organization access boundaries', () => {
  it('denies a non-member and an absent viewer', async () => {
    const uc = new GetOrganizationByIdUseCase(fake({ organizations: { findUnique: async () => org } }));
    await expect(uc.execute(org.id, 'outsider')).rejects.toBeInstanceOf(NotFoundException);
    await expect(uc.execute(org.id)).rejects.toBeInstanceOf(NotFoundException);
  });
  it('rejects a generic invitation before consulting persistence', async () => {
    const findUnique = jest.fn(); const uc = new JoinOrganizationByCodeUseCase(fake({ organizations: { findUnique } }), fake({}));
    await expect(uc.execute('outsider', { code: 'BROTAR' })).rejects.toThrow(); expect(findUnique).not.toHaveBeenCalled();
  });
  it('denies the owner role both at DTO and use-case boundaries', async () => {
    const dto = Object.assign(new UpdateMemberRoleDto(), { role: 'owner' });
    expect((await validate(dto)).length).toBeGreaterThan(0);
    await expect(new UpdateOrganizationMemberUseCase(fake({}), fake({})).updateRole('admin', org.id, 'target', fake(dto))).rejects.toBeInstanceOf(BadRequestException);
  });
  it('does not let a team admin promote another admin', async () => {
    const updateMany = jest.fn();
    const uc = new UpdateOrganizationMemberUseCase(fake({ organization_members: { findUnique: async () => ({ role_in_org: 'admin' }), updateMany } }), fake({}));
    await expect(uc.updateRole('admin', org.id, 'target', { role: 'admin' })).rejects.toBeInstanceOf(ForbiddenException);
    expect(updateMany).not.toHaveBeenCalled();
  });
  it('lets members read their team but only owners/admins see invitations', async () => {
    process.env.JWT_SECRET ||= 'unit-test-only-signing-key';
    const makeOrg = (role: string) => ({ ...org, legal_name: 'Equipo Prueba', tax_id: 'TEST', created_at: new Date(), organization_members: [{ user_id: 'member', role_in_org: role, created_at: new Date(), users: { id: 'member', full_name: 'Persona', email: 'person@example.invalid', avatar_url: null } }] });
    const member = new GetOrganizationByIdUseCase(fake({ organizations: { findUnique: async () => makeOrg('member') } }));
    expect((await member.execute(org.id, 'member')).inviteCode).toBe('');
    const owner = new GetOrganizationByIdUseCase(fake({ organizations: { findUnique: async () => makeOrg('owner') } }));
    expect((await owner.execute(org.id, 'member')).inviteCode).toMatch(/^BROTAR-/);
  });
  it('joins an exact signed target without overwriting an existing role', async () => {
    process.env.JWT_SECRET ||= 'unit-test-only-signing-key';
    const upsert = jest.fn<(...args: any[]) => Promise<any>>().mockResolvedValue({});
    const findUnique = jest.fn<(...args: any[]) => Promise<any>>().mockResolvedValue(org);
    const uc = new JoinOrganizationByCodeUseCase(fake({ organizations: { findUnique }, organization_members: { findUnique: async () => ({ role_in_org: 'admin' }), upsert } }), fake({ execute: async () => ({ id: org.id, myRole: 'admin' }) }));
    const result = await uc.execute('member', { code: createOrganizationInvite(org.id) });
    expect(findUnique).toHaveBeenCalledWith({ where: { id: org.id } });
    expect(upsert.mock.calls[0][0].update).toEqual({});
    expect(result.myRole).toBe('admin'); expect(result.alreadyMember).toBe(true);
  });

});
