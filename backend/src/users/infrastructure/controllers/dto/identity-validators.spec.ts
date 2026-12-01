import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { CreateUserHttpDto } from './create-user.http-dto';
import { SubmitKycHttpDto } from './submit-kyc.http-dto';

const baseUser = { email: 'persona@example.test', password: 'Password123!', fullName: 'María Pérez' };
const errorsFor = async (data: object) =>
  (await validate(plainToInstance(CreateUserHttpDto, { ...baseUser, ...data }))).map((e) => e.property);

describe('Validaciones de CI y celular (QA: letras en CI, codigo de area, mas de 8 digitos)', () => {
  it.each(['CI 1234567 LP', '1234567', 'CI 12345678 CB'])('acepta el CI %s', async (documentId) => {
    expect(await errorsFor({ documentType: 'CI', documentId })).not.toContain('documentId');
  });

  it.each(['CI 12A4567 LP', 'ABC1234', 'CI 12', '12345678901'])('rechaza el CI %s', async (documentId) => {
    expect(await errorsFor({ documentType: 'CI', documentId })).toContain('documentId');
  });

  it.each(['+591 71234567', '71234567', '+591-61234567', '+51 987654321'])('acepta el celular %s', async (phone) => {
    expect(await errorsFor({ phone })).not.toContain('phone');
  });

  it.each(['+591 712345678', '59171234567', '591 71234567', '+591 51234567', '7123456', 'abc12345'])(
    'rechaza el celular %s',
    async (phone) => {
      expect(await errorsFor({ phone })).toContain('phone');
    },
  );

  it('KYC: el CI no acepta letras', async () => {
    const dto = plainToInstance(SubmitKycHttpDto, {
      documentId: '12A4567', documentType: 'CI', phone: '71234567', documentFrontUrl: 'x', documentBackUrl: 'y',
    });
    expect((await validate(dto)).map((e) => e.property)).toContain('documentId');
  });
});
