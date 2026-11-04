import { Inject, Injectable, Logger } from '@nestjs/common';
import { USER_REPOSITORY_PORT } from '../ports/user.repository.port';
import type { UserRepositoryPort } from '../ports/user.repository.port';
import { PASSWORD_HASHER_PORT } from '../ports/password-hasher.port';
import type { PasswordHasherPort } from '../ports/password-hasher.port';
import type { ForgotPasswordDto, ForgotPasswordResponseDto } from '../dto/forgot-password.dto';
import { NotificationService } from '../../../notifications/application/notification.service';
import { PasswordRecoveryNotification } from '../../../notifications/domain/password-recovery.notification';
import * as crypto from 'crypto';

@Injectable()
export class ForgotPasswordUseCase {
  private readonly logger = new Logger(ForgotPasswordUseCase.name);

  constructor(
    @Inject(USER_REPOSITORY_PORT)
    private readonly userRepository: UserRepositoryPort,
    @Inject(PASSWORD_HASHER_PORT)
    private readonly passwordHasher: PasswordHasherPort,
    private readonly notificationService: NotificationService,
  ) {}

  public async execute(dto: ForgotPasswordDto): Promise<ForgotPasswordResponseDto> {
    const normalizedEmail = dto.email.toLowerCase().trim();
    const user = await this.userRepository.findByEmail(normalizedEmail);

    if (user && user.isActive()) {
      // Generar contraseña temporal sencilla de 8 dígitos (fácil de leer y escribir)
      const tempPassword = Math.floor(10000000 + crypto.randomInt(90000000)).toString();

      const hashedPassword = await this.passwordHasher.hash(tempPassword);
      user.changePassword(hashedPassword);
      await this.userRepository.update(user);

      this.logger.log(
        `[RECUPERACIÓN DE CONTRASEÑA] Correo: ${normalizedEmail} | Contraseña temporal generada: ${tempPassword}`,
      );

      // Despachar notificación multicanal (Email / Push / SMS)
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
      const notification = new PasswordRecoveryNotification(
        {
          id: user.getId(),
          name: user.getFullName(),
          email: user.getEmail(),
        },
        {
          userName: user.getFullName(),
          tempPassword,
          loginUrl: `${frontendUrl}/login`,
        },
      );

      try {
        await this.notificationService.dispatch(notification);
      } catch (err) {
        this.logger.error(
          `[RECUPERACIÓN DE CONTRASEÑA] Error al despachar notificación a ${normalizedEmail}:`,
          err,
        );
      }
    } else {
      this.logger.log(
        `[RECUPERACIÓN DE CONTRASEÑA] Intento para correo no encontrado o inactivo: ${normalizedEmail}`,
      );
    }

    // Respuesta genérica para evitar filtración y enumeración de usuarios
    return {
      success: true,
      message:
        'Si el correo electrónico está registrado en Brotar, se ha enviado un correo con instrucciones y tu clave temporal para restablecer el acceso.',
    };
  }
}
