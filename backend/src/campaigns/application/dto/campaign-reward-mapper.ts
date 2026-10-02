import type { CampaignReward } from '../../domain/entities/campaign-reward.entity';
import type { CampaignRewardResponseDto } from './campaign-reward-response.dto';

export function toCampaignRewardResponseDto(
  reward: CampaignReward,
  currency: string,
): CampaignRewardResponseDto {
  return {
    id: reward.getId(),
    campaignId: reward.getCampaignId(),
    title: reward.getTitle(),
    description: reward.getDescription(),
    minimumContribution: reward.getMinimumContribution(),
    currency,
    quantityTotal: reward.getQuantityTotal(),
    estimatedDeliveryOn: reward.getEstimatedDeliveryOn(),
    createdAt: reward.getCreatedAt().toISOString(),
    updatedAt: reward.getUpdatedAt().toISOString(),
  };
}
