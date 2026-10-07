export interface CampaignRewardResponseDto {
  id: string;
  campaignId: string;
  title: string;
  description: string;
  minimumContribution: number;
  /** Taken from the campaign. */
  currency: string;
  /** `null` means unlimited availability. */
  quantityTotal: number | null;
  /** YYYY-MM-DD. */
  estimatedDeliveryOn: string;
  createdAt: string;
  updatedAt: string;
}
