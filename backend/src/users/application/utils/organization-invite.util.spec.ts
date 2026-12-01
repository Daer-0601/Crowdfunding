import { createOrganizationInvite, readOrganizationInvite } from './organization-invite.util';
const id = '12345678-1234-4234-8234-123456789abc';
describe('Organization invitations', () => {
  beforeEach(() => { process.env.JWT_SECRET ||= 'unit-test-only-signing-key'; });
  it('accepts exact signed invitations and rejects tampering and expiration', () => {
    const now = Date.now(); const code = createOrganizationInvite(id, now);
    expect(readOrganizationInvite(code, now)).toBe(id);
    expect(() => readOrganizationInvite(code.replace('12345678', '22345678'), now)).toThrow();
    expect(() => readOrganizationInvite(code, now + 8 * 86400000)).toThrow();
  });
  it.each(['BROTAR', 'TEAM', 'BROTAR-123456', '1234', id, 'NIT-123'])('rejects generic, legacy, partial and tax-ID codes: %s', code => {
    expect(() => readOrganizationInvite(code)).toThrow();
  });
});
