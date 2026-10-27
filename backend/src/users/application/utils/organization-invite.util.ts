import { createHmac, timingSafeEqual } from 'node:crypto';
import { BadRequestException } from '@nestjs/common';
import { getJwtSecret } from '../../infrastructure/config/jwt.config';
const TTL = 7 * 86400;
function signature(body: string) {
  return createHmac('sha256', process.env.ORGANIZATION_INVITE_SECRET || getJwtSecret())
    .update(`brotar-organization-invite-v1:${body}`).digest('hex').toUpperCase();
}
export function createOrganizationInvite(orgId: string, now = Date.now()): string {
  // Stable within a day; expires in at most seven days. Independent purpose from access JWTs.
  const expires = (Math.floor(now / 86400000) * 86400 + TTL).toString(36).toUpperCase();
  const body = `${orgId.replaceAll('-', '').toUpperCase()}-${expires}`;
  return `BROTAR-${body}-${signature(body)}`;
}
export function readOrganizationInvite(raw: string, now = Date.now()): string {
  const match = /^BROTAR-([A-F0-9]{32})-([A-Z0-9]{1,10})-([A-F0-9]{64})$/.exec(raw.trim().toUpperCase());
  const invalid = () => new BadRequestException('La invitación no es válida o ha vencido. Solicita una nueva al administrador.');
  if (!match) throw invalid();
  const [, id, expiry, sig] = match;
  const expires = Number.parseInt(expiry, 36);
  if (expires <= Math.floor(now / 1000) || expires > Math.floor(now / 1000) + TTL) throw invalid();
  const expected = signature(`${id}-${expiry}`);
  if (!timingSafeEqual(Buffer.from(sig, 'hex'), Buffer.from(expected, 'hex'))) throw invalid();
  return `${id.slice(0, 8)}-${id.slice(8, 12)}-${id.slice(12, 16)}-${id.slice(16, 20)}-${id.slice(20)}`.toLowerCase();
}
export const canInviteMembers = (role?: string) => role === 'owner' || role === 'admin';
