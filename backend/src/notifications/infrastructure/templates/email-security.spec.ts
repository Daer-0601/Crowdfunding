import { jest } from '@jest/globals';
import { EmailTemplateRenderer } from './email-template.renderer';
import { PasswordRecoveryNotification } from '../../domain/password-recovery.notification';
import { EmailChannelProvider } from '../providers/email-channel.provider';
it('escapes recipient markup and sends a reset link instead of a password', () => {
  const n = new PasswordRecoveryNotification({ id: 'fake', name: '<img src=x>', email: 'person@example.invalid' }, { resetUrl: 'https://example.invalid/recuperar-password#token=test-fixture' });
  const result = new EmailTemplateRenderer().render(n);
  expect(result.html).not.toContain('<img src=x>');
  expect(result.html).toContain('&lt;img src=x&gt;');
  expect(result.text).not.toContain('contraseña temporal');
});
it('does not log email bodies or reset links without SMTP', async () => {
  const log = jest.fn();
  const n = new PasswordRecoveryNotification({ id: 'fake', name: 'Persona', email: 'person@example.invalid' }, { resetUrl: 'https://example.invalid/#test-fixture-secret' });
  const fake = {
    isConfigured: false,
    templateRenderer: new EmailTemplateRenderer(),
    logger: { log, warn: log, error: log },
    assertAvailable: () => { throw new Error('SMTP no configurado'); },
  };
  // Sin SMTP, la recuperacion se rechaza en vez de imprimir el enlace.
  await expect(EmailChannelProvider.prototype.send.call(fake as never, n)).rejects.toThrow();
  expect(JSON.stringify(log.mock.calls)).not.toContain('test-fixture-secret');
  expect(JSON.stringify(log.mock.calls)).not.toContain('person@example.invalid');
});
