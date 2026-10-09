import { Injectable, Inject, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../../shared/persistence/prisma.service';
import type { OwnerUserResponseDto } from '../dto/user-response.dto';
import { PASSWORD_HASHER_PORT, type PasswordHasherPort } from '../ports/password-hasher.port';
import { GetUserByIdUseCase } from './get-user-by-id.use-case';

export interface UpdateMyProfileDto {
  fullName?: string;
  phone?: string | null;
  avatarUrl?: string | null;
  currentPassword?: string;
  newPassword?: string;
}

@Injectable()
export class UpdateMyProfileUseCase {
  constructor(
    private readonly prisma: PrismaService,
    private readonly getUserByIdUseCase: GetUserByIdUseCase,
    @Inject(PASSWORD_HASHER_PORT)
    private readonly passwordHasher: PasswordHasherPort,
  ) {}

  public async execute(userId: string, dto: UpdateMyProfileDto): Promise<OwnerUserResponseDto> {
    const user = await this.prisma.users.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }

    const updateData: Record<string, any> = {};

    if (dto.fullName !== undefined) {
      const cleanName = dto.fullName.trim();
      if (cleanName.length < 2) {
        throw new BadRequestException('El nombre debe tener al menos 2 caracteres');
      }
      updateData.full_name = cleanName;
    }

    if (dto.phone !== undefined) {
      updateData.phone = dto.phone ? dto.phone.trim() : null;
    }

    if (dto.avatarUrl !== undefined) {
      updateData.avatar_url = dto.avatarUrl ? dto.avatarUrl.trim() : null;
    }

    // Password change
    if (dto.newPassword) {
      if (!dto.currentPassword) {
        throw new BadRequestException('Debes ingresar tu contraseña actual para cambiarla');
      }

      const isMatch = await this.passwordHasher.compare(dto.currentPassword, user.password_hash);
      if (!isMatch) {
        throw new BadRequestException('La contraseña actual es incorrecta');
      }

      if (dto.newPassword.length < 6) {
        throw new BadRequestException('La nueva contraseña debe tener al menos 6 caracteres');
      }

      updateData.password_hash = await this.passwordHasher.hash(dto.newPassword);
    }

    if (Object.keys(updateData).length > 0) {
      await this.prisma.users.update({
        where: { id: userId },
        data: updateData,
      });
    }

    return this.getUserByIdUseCase.executeForOwner(userId);
  }
}
