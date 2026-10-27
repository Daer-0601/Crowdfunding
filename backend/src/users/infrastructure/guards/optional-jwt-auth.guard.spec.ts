import { OptionalJwtAuthGuard } from './optional-jwt-auth.guard';
import { UnauthorizedException } from '@nestjs/common';
it('does not downgrade a rejected bearer token to anonymous', () => {
  const guard = new OptionalJwtAuthGuard();
  expect(() => guard.handleRequest(null, null)).toThrow(UnauthorizedException);
  expect(guard.handleRequest(null, { id: 'valid-user' })).toEqual({ id: 'valid-user' });
});
