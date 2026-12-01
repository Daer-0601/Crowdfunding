import {
  Injectable,
  Inject,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../shared/persistence/prisma.service';
import type { OwnerUserResponseDto } from '../dto/user-response.dto';
import { PASSWORD_HASHER_PORT, type PasswordHasherPort } from '../ports/password-hasher.port';
import {
  TOKEN_SERVICE_PORT,
  type TokenServicePort,
} from '../ports/token-service.port';
import {
  USER_REPOSITORY_PORT,
  type UserRepositoryPort,
} from '../ports/user.repository.port';
import { GetUserByIdUseCase } from './get-user-by-id.use-case';
import { incrementUserTokenVersion } from '../../infrastructure/persistence/increment-user-token-version';
import { UserValidationRules } from '../../domain/rules/user-validation.rules';
import { FileSignatureValidator } from '../../../shared/utils/file-signature-validator.util';

export interface UpdateMyProfileDto {
  fullName?: string;
  phone?: string | null;
  avatarUrl?: string | null;
  currentPassword?: string;
  newPassword?: string;
}

export type UpdateMyProfileResult = OwnerUserResponseDto & {
  accessToken?: string;
};

@Injectable()
export class UpdateMyProfileUseCase {
  constructor(
    private readonly prisma: PrismaService,
    private readonly getUserByIdUseCase: GetUserByIdUseCase,
    @Inject(PASSWORD_HASHER_PORT)
    private readonly passwordHasher: PasswordHasherPort,
    @Inject(USER_REPOSITORY_PORT)
    private readonly userRepository: UserRepositoryPort,
    @Inject(TOKEN_SERVICE_PORT)
    private readonly tokenService: TokenServicePort,
  ) {}

  public async execute(
    userId: string,
    dto: UpdateMyProfileDto,
  ): Promise<UpdateMyProfileResult> {
    const user = await this.prisma.users.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }

    const forceFlag = await this.prisma.user_must_change_password.findUnique({
      where: { user_id: userId },
    });
    const forcingChange = Boolean(forceFlag);

    const updateData: Record<string, unknown> = {};

    if (dto.fullName !== undefined) {
      try {
        UserValidationRules.validateFullName(dto.fullName);
      } catch (error) {
        throw new BadRequestException((error as Error).message);
      }
      updateData.full_name = UserValidationRules.normalizeFullName(dto.fullName);
    }

    if (dto.phone !== undefined) {
      updateData.phone = dto.phone ? dto.phone.trim() : null;
    }

    if (dto.avatarUrl !== undefined) {
      // Misma validacion de firma de imagen que KYC (aporte de la rama de Joel).
      if (dto.avatarUrl) FileSignatureValidator.validateImageDataUrl(dto.avatarUrl, 'Imagen de perfil');
      updateData.avatar_url = dto.avatarUrl ? dto.avatarUrl.trim() : null;
    }

    if (forcingChange && !dto.newPassword) {
      throw new BadRequestException(
        'Debes establecer una nueva contraseña distinta a la temporal',
      );
    }

    let passwordChanged = false;

    if (dto.newPassword) {
      if (!forcingChange) {
        if (!dto.currentPassword) {
          throw new BadRequestException(
            'Debes ingresar tu contraseña actual para cambiarla',
          );
        }

        const isMatch = await this.passwordHasher.compare(
          dto.currentPassword,
          user.password_hash,
        );
        if (!isMatch) {
          throw new BadRequestException('La contraseña actual es incorrecta');
        }
      }

      try {
        UserValidationRules.validateRawPassword(dto.newPassword);
      } catch (error) {
        throw new BadRequestException((error as Error).message);
      }

      if (Buffer.byteLength(dto.newPassword, 'utf8') > 72) {
        throw new BadRequestException(
          'La nueva contraseña no puede superar 72 bytes',
        );
      }

      const reusesCurrent = await this.passwordHasher.compare(
        dto.newPassword,
        user.password_hash,
      );
      if (reusesCurrent) {
        throw new BadRequestException(
          forcingChange
            ? 'No puedes reutilizar la contraseña temporal'
            : 'La nueva contraseña debe ser distinta a la actual',
        );
      }

      updateData.password_hash = await this.passwordHasher.hash(dto.newPassword);
      passwordChanged = true;
    }

    if (Object.keys(updateData).length === 0) {
      return this.getUserByIdUseCase.executeForOwner(userId);
    }

    if (passwordChanged) {
      await this.prisma.$transaction(async (tx) => {
        await tx.users.update({
          where: { id: userId },
          data: updateData,
        });
        await tx.user_must_change_password.deleteMany({
          where: { user_id: userId },
        });
        await incrementUserTokenVersion(tx, userId);
      });

      const refreshed = await this.userRepository.findById(userId);
      if (!refreshed) {
        throw new NotFoundException('Usuario no encontrado');
      }
      const owner = await this.getUserByIdUseCase.executeForOwner(userId);
      const tokens = await this.tokenService.generateTokens(refreshed);
      return { ...owner, accessToken: tokens.accessToken };
    }

    await this.prisma.users.update({
      where: { id: userId },
      data: updateData,
    });

    return this.getUserByIdUseCase.executeForOwner(userId);
  }
}
