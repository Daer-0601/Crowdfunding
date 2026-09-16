import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { USER_REPOSITORY_PORT } from '../ports/user.repository.port';
import type { UserRepositoryPort } from '../ports/user.repository.port';
import type { SubmitKycDto } from '../dto/submit-kyc.dto';
import type { UserResponseDto } from '../dto/user-response.dto';
import { UserDtoMapper } from '../mappers/user-dto.mapper';

@Injectable()
export class SubmitKycUseCase {
  constructor(
    @Inject(USER_REPOSITORY_PORT)
    private readonly userRepository: UserRepositoryPort,
  ) {}

  public async execute(userId: string, dto: SubmitKycDto): Promise<UserResponseDto> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundException(`Usuario con ID "${userId}" no encontrado.`);
    }

    user.submitKyc({
      documentId: dto.documentId,
      documentType: dto.documentType,
      organizationName: dto.organizationName,
      phone: dto.phone,
      documentFrontUrl: dto.documentFrontUrl,
      documentBackUrl: dto.documentBackUrl,
    });

    const updatedUser = await this.userRepository.update(user);
    return UserDtoMapper.toResponseDto(updatedUser);
  }
}
