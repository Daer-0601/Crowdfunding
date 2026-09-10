export interface UpdateKycDto {
  kycStatus: 'pending' | 'verified' | 'rejected' | 'requires_documentation';
}

export interface FilterUsersDto {
  role?: string;
  kycStatus?: string;
  search?: string;
}
