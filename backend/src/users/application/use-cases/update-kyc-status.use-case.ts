import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { KycStatus } from '../../domain/value-objects/kyc-status.vo';
import { USER_REPOSITORY_PORT } from '../ports/user.repository.port';
import type { UserRepositoryPort } from '../ports/user.repository.port';
import type { UpdateKycDto } from '../dto/update-kyc.dto';
import type { UserResponseDto } from '../dto/user-response.dto';
import { UserDtoMapper } from '../mappers/user-dto.mapper';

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
    user.updateKycStatus(newKycStatus, dto.notes, dto.rejectionReason);

    const updatedUser = await this.userRepository.update(user);

    return UserDtoMapper.toResponseDto(updatedUser);
  }
}
