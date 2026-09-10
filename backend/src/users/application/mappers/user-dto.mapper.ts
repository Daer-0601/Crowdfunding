import { User } from '../../domain/entities/user.entity';
import type { UserResponseDto } from '../dto/user-response.dto';

export class UserDtoMapper {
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
      documentId: user.getDocumentId(),
      documentType: user.getDocumentType(),
      organizationName: user.getOrganizationName(),
      kycSubmittedAt: user.getKycSubmittedAt()?.toISOString() ?? null,
      kycReviewedAt: user.getKycReviewedAt()?.toISOString() ?? null,
      kycRejectionReason: user.getKycRejectionReason(),
      kycNotes: user.getKycNotes(),
      documentFrontUrl: user.getDocumentFrontUrl(),
      documentBackUrl: user.getDocumentBackUrl(),
      createdAt: user.getCreatedAt().toISOString(),
      updatedAt: user.getUpdatedAt().toISOString(),
    };
  }
}
