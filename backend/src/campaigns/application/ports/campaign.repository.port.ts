import { Campaign } from '../../domain/entities/campaign.entity';

export const CAMPAIGN_REPOSITORY_PORT = Symbol('CAMPAIGN_REPOSITORY_PORT');

export interface CampaignFilterCriteria {
  category?: string;
  status?: string;
  creatorId?: string;
}

export interface CampaignRepositoryPort {
  save(campaign: Campaign): Promise<Campaign>;
  findById(id: string): Promise<Campaign | null>;
  findAll(criteria?: CampaignFilterCriteria): Promise<Campaign[]>;
  findByCreatorId(creatorId: string): Promise<Campaign[]>;
  update(campaign: Campaign): Promise<Campaign>;
  delete(id: string): Promise<void>;
}
