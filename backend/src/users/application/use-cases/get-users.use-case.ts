import { Inject, Injectable } from '@nestjs/common';
import { USER_REPOSITORY_PORT } from '../ports/user.repository.port';
import type { UserRepositoryPort } from '../ports/user.repository.port';
import type { FilterUsersDto } from '../dto/update-kyc.dto';
import type { UserResponseDto } from '../dto/user-response.dto';

@Injectable()
export class GetUsersUseCase {
  constructor(
    @Inject(USER_REPOSITORY_PORT)
    private readonly userRepository: UserRepositoryPort,
  ) {}

  public async execute(filter?: FilterUsersDto): Promise<UserResponseDto[]> {
    const users = await this.userRepository.findAll(filter);

    return users.map((user) => ({
      id: user.getId(),
      email: user.getEmail(),
      fullName: user.getFullName(),
      phone: user.getPhone(),
      role: user.getRole().getValue(),
      kycStatus: user.getKycStatus().getValue(),
      status: user.getStatus(),
      avatarUrl: user.getAvatarUrl(),
      createdAt: user.getCreatedAt().toISOString(),
      updatedAt: user.getUpdatedAt().toISOString(),
    }));
  }
}
