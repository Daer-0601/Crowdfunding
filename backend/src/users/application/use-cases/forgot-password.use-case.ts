import { Inject, Injectable, Logger } from '@nestjs/common';
import { randomBytes, createHash } from 'node:crypto';
import { USER_REPOSITORY_PORT, type UserRepositoryPort } from '../ports/user.repository.port';
import type { ForgotPasswordDto, ForgotPasswordResponseDto } from '../dto/forgot-password.dto';
import { PrismaService } from '../../../shared/persistence/prisma.service';
import { NotificationService } from '../../../notifications/application/notification.service';
import { PasswordRecoveryNotification } from '../../../notifications/domain/password-recovery.notification';

@Injectable()
export class ForgotPasswordUseCase {
  private readonly logger = new Logger(ForgotPasswordUseCase.name);
  constructor(
    @Inject(USER_REPOSITORY_PORT) private readonly userRepository: UserRepositoryPort,
    private readonly prisma: PrismaService,
    private readonly notificationService: NotificationService,
  ) {}
  async execute(dto: ForgotPasswordDto): Promise<ForgotPasswordResponseDto> {
    const response = { success: true, message: 'Si la cuenta está registrada, recibirás un enlace para restablecer tu contraseña.' };
    const user = await this.userRepository.findByEmail(dto.email.toLowerCase().trim());
    if (!user?.isActive()) return response;
    const now = new Date();
    // Account-level cooldown supplements the IP limiter. Requests never change credentials.
    const recent = await this.prisma.password_reset_tokens.findFirst({
      where: { user_id: user.getId(), created_at: { gt: new Date(now.getTime() - 60000) } }, select: { id: true },
    });
    if (recent) return response;
    const token = randomBytes(32).toString('hex');
    await this.prisma.password_reset_tokens.create({ data: {
      user_id: user.getId(), token_hash: createHash('sha256').update(token).digest('hex'),
      expires_at: new Date(now.getTime() + 15 * 60000),
    } });
    const link = new URL('/recuperar-password', process.env.FRONTEND_URL || 'http://localhost:5173');
    // Fragments are not sent in HTTP requests or referrers.
    link.hash = `token=${token}`;
    const notification = new PasswordRecoveryNotification(
      { id: user.getId(), name: user.getFullName(), email: user.getEmail() },
      { resetUrl: link.toString() },
    );
    await this.notificationService.dispatch(notification).catch(() => {
      this.logger.error('No se pudo entregar la notificación de recuperación.');
    });
    return response;
  }
}
