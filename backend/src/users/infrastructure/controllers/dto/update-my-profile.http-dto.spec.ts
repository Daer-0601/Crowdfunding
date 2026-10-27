import { validate } from 'class-validator';
import { UpdateMyProfileHttpDto } from './update-my-profile.http-dto';
import { ResetPasswordHttpDto } from './reset-password.http-dto';
it('rejects unknown profile fields and weak passwords', async () => {
  const dto = Object.assign(new UpdateMyProfileHttpDto(), { role: 'admin', newPassword: 'short' });
  const errors = await validate(dto, { whitelist: true, forbidNonWhitelisted: true });
  expect(errors.map(error => error.property)).toEqual(expect.arrayContaining(['role', 'newPassword']));
});
it('requires an exact reset token, not a partial code', async () => {
  const dto = Object.assign(new ResetPasswordHttpDto(), { token: 'a', password: 'ExamplePassword1!' });
  expect((await validate(dto)).map(error => error.property)).toContain('token');
});

it('rejects passwords exceeding bcrypt byte limits even when character length fits', async () => {
  const dto = Object.assign(new ResetPasswordHttpDto(), { token: 'a'.repeat(64), password: 'é'.repeat(40) });
  expect((await validate(dto)).map(error => error.property)).toContain('password');
});
