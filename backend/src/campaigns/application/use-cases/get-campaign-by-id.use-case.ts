import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { CAMPAIGN_REPOSITORY_PORT } from '../ports/campaign.repository.port';
import type { CampaignRepositoryPort } from '../ports/campaign.repository.port';
import type { CampaignResponseDto } from '../dto/campaign-response.dto';

@Injectable()
export class GetCampaignByIdUseCase {
  constructor(
    @Inject(CAMPAIGN_REPOSITORY_PORT)
    private readonly campaignRepository: CampaignRepositoryPort,
  ) {}

  public async execute(id: string): Promise<CampaignResponseDto> {
    const campaign = await this.campaignRepository.findById(id);

    if (!campaign) {
      throw new NotFoundException(`Campaña con ID "${id}" no encontrada.`);
    }

    return {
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
    };
  }
}
