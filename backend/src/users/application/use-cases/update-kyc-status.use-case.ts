import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { KycStatus } from '../../domain/value-objects/kyc-status.vo';
import { USER_REPOSITORY_PORT } from '../ports/user.repository.port';
import type { UserRepositoryPort } from '../ports/user.repository.port';
import type { UpdateKycDto } from '../dto/update-kyc.dto';
import type { UserResponseDto } from '../dto/user-response.dto';

@Injectable()
export class UpdateKycStatusUseCase {
  constructor(
    @Inject(USER_REPOSITORY_PORT)
    private readonly userRepository: UserRepositoryPort,
  ) {}

  public async execute(userId: string, dto: UpdateKycDto): Promise<UserResponseDto> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundException(`Usuario con ID "${userId}" no encontrado.`);
    }

    const newKycStatus = KycStatus.fromString(dto.kycStatus);
    user.updateKycStatus(newKycStatus);

    const updatedUser = await this.userRepository.update(user);

    return {
      id: updatedUser.getId(),
      email: updatedUser.getEmail(),
      fullName: updatedUser.getFullName(),
      phone: updatedUser.getPhone(),
      role: updatedUser.getRole().getValue(),
      kycStatus: updatedUser.getKycStatus().getValue(),
      status: updatedUser.getStatus(),
      avatarUrl: updatedUser.getAvatarUrl(),
      createdAt: updatedUser.getCreatedAt().toISOString(),
      updatedAt: updatedUser.getUpdatedAt().toISOString(),
    };
  }
}
