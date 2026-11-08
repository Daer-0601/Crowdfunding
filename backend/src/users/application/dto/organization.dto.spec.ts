import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdateMemberRoleDto } from './organization.dto';

describe('UpdateMemberRoleDto', () => {
  const errorsFor = async (payload: object) =>
    validate(plainToInstance(UpdateMemberRoleDto, payload));

  it.each(['admin', 'creator', 'member', 'collaborator'] as const)(
    'accepts assignable role %s',
    async (role) => {
      expect(await errorsFor({ role })).toHaveLength(0);
    },
  );

  it('rejects owner — ownership transfer is not available on this endpoint', async () => {
    const errors = await errorsFor({ role: 'owner' });
    expect(errors.map((error) => error.property)).toContain('role');
  });

  it.each(['superadmin', 'founder', '', 'OWNER', 'Admin'])(
    'rejects invalid role %p',
    async (role) => {
      const errors = await errorsFor({ role });
      expect(errors.map((error) => error.property)).toContain('role');
    },
  );

  it('rejects a missing role', async () => {
    const errors = await errorsFor({});
    expect(errors.map((error) => error.property)).toContain('role');
  });
});
