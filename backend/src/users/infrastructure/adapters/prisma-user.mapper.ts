import { users as PrismaUserModel, user_role as PrismaUserRole, kyc_status as PrismaKycStatus } from '@prisma/client';
import { User } from '../../domain/entities/user.entity';
import { UserRole } from '../../domain/value-objects/user-role.vo';
import { KycStatus } from '../../domain/value-objects/kyc-status.vo';
import { UserResponseDto } from '../../application/dto/user-response.dto';

export class PrismaUserMapper {
  public static toDomain(raw: PrismaUserModel): User {
    const roleVo = UserRole.fromString(raw.role);
    const kycVo = KycStatus.fromString(raw.kyc_status);

    return User.reconstitute({
      id: raw.id,
      email: raw.email,
      passwordHash: raw.password_hash,
      fullName: raw.full_name,
      phone: raw.phone,
      role: roleVo,
      kycStatus: kycVo,
      status: raw.status,
      avatarUrl: raw.avatar_url,
      createdAt: raw.created_at,
      updatedAt: raw.updated_at,
    });
  }

  public static toPersistence(user: User): {
    id: string;
    email: string;
    password_hash: string;
    full_name: string;
    phone: string | null;
    role: PrismaUserRole;
    kyc_status: PrismaKycStatus;
    status: string;
    avatar_url: string | null;
    created_at: Date;
    updated_at: Date;
  } {
    return {
      id: user.getId(),
      email: user.getEmail(),
      password_hash: user.getPasswordHash(),
      full_name: user.getFullName(),
      phone: user.getPhone(),
      role: user.getRole().getValue() as PrismaUserRole,
      kyc_status: user.getKycStatus().getValue() as PrismaKycStatus,
      status: user.getStatus(),
      avatar_url: user.getAvatarUrl(),
      created_at: user.getCreatedAt(),
      updated_at: user.getUpdatedAt(),
    };
  }

  public static toResponseDto(user: User): UserResponseDto {
    return {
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
    };
  }
}
