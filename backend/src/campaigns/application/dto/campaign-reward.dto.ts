export interface CreateCampaignRewardDto {
  campaignId: string;
  authenticatedUserId: string;
  title: string;
  description: string;
  minimumContribution: number;
  /** `null` means unlimited availability. */
  quantityTotal: number | null;
  /** YYYY-MM-DD. */
  estimatedDeliveryOn: string;
}

/** Omitted fields are kept as stored. */
export interface UpdateCampaignRewardDto {
  title?: string;
  description?: string;
  minimumContribution?: number;
  quantityTotal?: number | null;
  estimatedDeliveryOn?: string;
}

export interface UpdateCampaignRewardCommand {
  campaignId: string;
  rewardId: string;
  authenticatedUserId: string;
  changes: UpdateCampaignRewardDto;
}

export interface DeleteCampaignRewardCommand {
  campaignId: string;
  rewardId: string;
  authenticatedUserId: string;
}
