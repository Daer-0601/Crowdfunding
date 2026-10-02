import { CampaignReward } from '../../domain/entities/campaign-reward.entity';

export const CAMPAIGN_REWARD_REPOSITORY_PORT = Symbol('CAMPAIGN_REWARD_REPOSITORY_PORT');

export interface CampaignRewardRepositoryPort {
  save(reward: CampaignReward): Promise<CampaignReward>;
  update(reward: CampaignReward): Promise<CampaignReward>;
  findById(id: string): Promise<CampaignReward | null>;
  /** Ordered by creation date, oldest first. */
  findByCampaignId(campaignId: string): Promise<CampaignReward[]>;
  delete(id: string): Promise<void>;
}
