import { UserResponseDto } from './user-response.dto';

export interface UpdateKycDto {
  kycStatus: 'pending' | 'verified' | 'rejected' | 'requires_documentation';
}

export interface FilterUsersDto {
  role?: string;
  kycStatus?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedUsersResponseDto {
  data: UserResponseDto[];
  meta: PaginationMeta;
}
