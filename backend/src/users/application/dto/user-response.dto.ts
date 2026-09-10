export interface UserResponseDto {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: string;
  kycStatus: string;
  status: string;
  avatarUrl: string | null;
  createdAt: string;
  updatedAt: string;
}
