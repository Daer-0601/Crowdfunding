import { apiClient } from './apiClient.ts';

export type KycStatusType = 'pending' | 'verified' | 'rejected' | 'requires_documentation';

export interface UserDto {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: string;
  kycStatus: KycStatusType;
  status: string;
  avatarUrl: string | null;
  documentId?: string | null;
  documentType?: string | null;
  organizationName?: string | null;
  kycSubmittedAt?: string | null;
  kycReviewedAt?: string | null;
  kycRejectionReason?: string | null;
  kycNotes?: string | null;
  documentFrontUrl?: string | null;
  documentBackUrl?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedUsersResponse {
  data: UserDto[];
  meta: PaginationMeta;
}

export interface UserFilterParams {
  role?: string;
  kycStatus?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export const usersApi = {
  async getUsers(params?: UserFilterParams): Promise<PaginatedUsersResponse> {
    const { data } = await apiClient.get<PaginatedUsersResponse>('/users', {
      params,
    });
    return data;
  },

  async getUserById(id: string): Promise<UserDto> {
    const { data } = await apiClient.get<UserDto>(`/users/${id}`);
    return data;
  },

  async updateKycStatus(id: string, kycStatus: KycStatusType): Promise<UserDto> {
    const { data } = await apiClient.patch<UserDto>(`/users/${id}/kyc-status`, {
      kycStatus,
    });
    return data;
  },
};
