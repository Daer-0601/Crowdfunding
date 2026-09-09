import { Inject, Injectable } from '@nestjs/common';
import { CAMPAIGN_REPOSITORY_PORT } from '../ports/campaign.repository.port';
import type { CampaignRepositoryPort } from '../ports/campaign.repository.port';
import type { FilterCampaignsDto } from '../dto/filter-campaigns.dto';
import type { CampaignResponseDto } from '../dto/campaign-response.dto';

@Injectable()
export class GetCampaignsUseCase {
  constructor(
    @Inject(CAMPAIGN_REPOSITORY_PORT)
    private readonly campaignRepository: CampaignRepositoryPort,
  ) {}

  public async execute(filter?: FilterCampaignsDto): Promise<CampaignResponseDto[]> {
    const campaigns = await this.campaignRepository.findAll(filter);

    return campaigns.map((campaign) => ({
      id: campaign.getId(),
      title: campaign.getTitle(),
      description: campaign.getDescription(),
      category: campaign.getCategory(),
      targetAmount: campaign.getTargetAmount(),
      currentAmount: campaign.getCurrentAmount(),
      creatorId: campaign.getCreatorId(),
      status: campaign.getStatus().getValue(),
      deadline: campaign.getDeadline().toISOString(),
      progressPercentage: campaign.getProgressPercentage(),
      coverImage: campaign.getCoverImage(),
      location: campaign.getLocation(),
      createdAt: campaign.getCreatedAt().toISOString(),
      updatedAt: campaign.getUpdatedAt().toISOString(),
    }));
  }
}
