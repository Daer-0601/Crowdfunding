import { createHmac } from 'node:crypto';
import { getJwtSecret } from './jwt.config';
export function credentialVersion(passwordHash: string): string {
  return createHmac('sha256', getJwtSecret()).update(`brotar-session-v1:${passwordHash}`).digest('base64url');
}
