import { SetMetadata } from '@nestjs/common';

export const ALLOW_WHEN_MUST_CHANGE_PASSWORD_KEY = 'allowWhenMustChangePassword';

/** Marks routes that remain usable while mustChangePassword is active. */
export const AllowWhenMustChangePassword = () =>
  SetMetadata(ALLOW_WHEN_MUST_CHANGE_PASSWORD_KEY, true);
