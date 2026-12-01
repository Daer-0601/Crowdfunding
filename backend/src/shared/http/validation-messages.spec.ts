import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { ReplyDisputeHttpDto } from '../../finance/infrastructure/controllers/dto/finance.http-dto';
import { collectValidationMessages } from './validation-messages';

describe('Mensajes de validacion en espanol (QA: error al superar 2000 caracteres)', () => {
  it('traduce el limite de caracteres en vez de mostrar el mensaje tecnico en ingles', async () => {
    const dto = plainToInstance(ReplyDisputeHttpDto, { body: 'a'.repeat(2500) });
    const messages = collectValidationMessages(await validate(dto));
    expect(messages).toEqual(['El campo "mensaje" no puede superar 2000 caracteres.']);
  });

  it('respeta los mensajes que ya estan en espanol', () => {
    const messages = collectValidationMessages([
      { property: 'title', constraints: { maxLength: 'El título no puede exceder 200 caracteres.' }, children: [] },
    ]);
    expect(messages).toEqual(['El título no puede exceder 200 caracteres.']);
  });

  it('traduce campos que no estan permitidos', () => {
    const messages = collectValidationMessages([
      { property: 'role', constraints: { whitelistValidation: 'property role should not exist' }, children: [] },
    ]);
    expect(messages).toEqual(['El campo "role" no está permitido.']);
  });
});
