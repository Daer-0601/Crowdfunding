export interface FilterCampaignsDto {
  category?: string;
  status?: string;
  ownerUserId?: string;
  page?: number;
  limit?: number;
}

export interface PaginatedCampaignsDto<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}
