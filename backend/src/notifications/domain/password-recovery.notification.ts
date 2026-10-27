import { Notification } from './notification.base';
import type { NotificationRecipient } from './notification.types';
export class PasswordRecoveryNotification extends Notification {
  constructor(recipient: NotificationRecipient, private readonly payload: { resetUrl: string }) { super(recipient, ['EMAIL']); }
  getSubject() { return 'Restablece tu contraseña de Brotar'; }
  getTemplateKey() { return 'PASSWORD_RECOVERY'; }
  getPayload(): Record<string, unknown> { return { resetUrl: this.payload.resetUrl }; }
}
