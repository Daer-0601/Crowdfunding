export interface UserResponseDto {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: string;
  kycStatus: string;
  status: string;
  avatarUrl: string | null;
  documentId: string | null;
  documentType: string | null;
  organizationName: string | null;
  kycSubmittedAt: string | null;
  kycReviewedAt: string | null;
  kycRejectionReason: string | null;
  kycNotes: string | null;
  documentFrontUrl: string | null;
  documentBackUrl: string | null;
  createdAt: string;
  updatedAt: string;
}
