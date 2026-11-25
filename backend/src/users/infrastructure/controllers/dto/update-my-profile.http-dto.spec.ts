import { validate } from 'class-validator';
import { UpdateMyProfileHttpDto } from './update-my-profile.http-dto';
import { ResetPasswordHttpDto } from './reset-password.http-dto';
it('rejects unknown profile fields and weak passwords', async () => {
  const dto = Object.assign(new UpdateMyProfileHttpDto(), { role: 'admin', newPassword: 'short' });
  const errors = await validate(dto, { whitelist: true, forbidNonWhitelisted: true });
  expect(errors.map(error => error.property)).toEqual(expect.arrayContaining(['role', 'newPassword']));
});
it('requires the reset link token and a new password of at least 8 characters', async () => {
  const dto = Object.assign(new ResetPasswordHttpDto(), { token: '', newPassword: 'short' });
  expect((await validate(dto)).map(error => error.property)).toEqual(expect.arrayContaining(['token', 'newPassword']));
});
