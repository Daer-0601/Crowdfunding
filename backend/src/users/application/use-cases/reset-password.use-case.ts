import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { PrismaService } from '../../../shared/persistence/prisma.service';
import { PASSWORD_HASHER_PORT, type PasswordHasherPort } from '../ports/password-hasher.port';
import { UserValidationRules } from '../../domain/rules/user-validation.rules';

@Injectable()
export class ResetPasswordUseCase {
  constructor(private readonly prisma: PrismaService,
    @Inject(PASSWORD_HASHER_PORT) private readonly hasher: PasswordHasherPort) {}

  async execute(dto: { token: string; password: string }) {
    if (!/^[a-f0-9]{64}$/.test(dto.token)) throw new BadRequestException('El enlace no es válido o ha vencido.');
    try { UserValidationRules.validateRawPassword(dto.password); } catch { throw new BadRequestException('La contraseña debe tener entre 8 y 72 bytes.'); }
    const tokenHash = createHash('sha256').update(dto.token).digest('hex');
    const reset = await this.prisma.password_reset_tokens.findUnique({ where: { token_hash: tokenHash } });
    if (!reset || reset.used_at || reset.expires_at <= new Date()) throw new BadRequestException('El enlace no es válido o ha vencido.');
    const passwordHash = await this.hasher.hash(dto.password);
    await this.prisma.$transaction(async tx => {
      // Atomic consumption: parallel submissions of one token cannot both succeed.
      const claimed = await tx.password_reset_tokens.updateMany({
        where: { id: reset.id, used_at: null, expires_at: { gt: new Date() } }, data: { used_at: new Date() },
      });
      if (claimed.count !== 1) throw new BadRequestException('El enlace no es válido o ha vencido.');
      const changed = await tx.users.updateMany({ where: { id: reset.user_id, status: 'active' }, data: { password_hash: passwordHash, updated_at: new Date() } });
      if (changed.count !== 1) throw new BadRequestException('El enlace no es válido o ha vencido.');
      await tx.password_reset_tokens.updateMany({ where: { user_id: reset.user_id, used_at: null }, data: { used_at: new Date() } });
    });
    return { success: true, message: 'Contraseña actualizada. Inicia sesión con tu nueva contraseña.' };
  }
}
