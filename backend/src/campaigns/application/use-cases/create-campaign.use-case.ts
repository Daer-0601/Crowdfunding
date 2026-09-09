import { Inject, Injectable } from '@nestjs/common';
import { Campaign } from '../../domain/entities/campaign.entity';
import { CAMPAIGN_REPOSITORY_PORT } from '../ports/campaign.repository.port';
import type { CampaignRepositoryPort } from '../ports/campaign.repository.port';
import type { CreateCampaignDto } from '../dto/create-campaign.dto';
import type { CampaignResponseDto } from '../dto/campaign-response.dto';

@Injectable()
export class CreateCampaignUseCase {
  constructor(
    @Inject(CAMPAIGN_REPOSITORY_PORT)
    private readonly campaignRepository: CampaignRepositoryPort,
  ) {}

  public async execute(dto: CreateCampaignDto): Promise<CampaignResponseDto> {
    const deadlineDate = dto.deadline instanceof Date ? dto.deadline : new Date(dto.deadline);

    const campaign = Campaign.create({
      title: dto.title,
      description: dto.description,
      category: dto.category,
      targetAmount: dto.targetAmount,
      creatorId: dto.creatorId,
      deadline: deadlineDate,
      coverImage: dto.coverImage,
      location: dto.location,
    });

    const savedCampaign = await this.campaignRepository.save(campaign);

    return {
      id: savedCampaign.getId(),
      title: savedCampaign.getTitle(),
      description: savedCampaign.getDescription(),
      category: savedCampaign.getCategory(),
      targetAmount: savedCampaign.getTargetAmount(),
      currentAmount: savedCampaign.getCurrentAmount(),
      creatorId: savedCampaign.getCreatorId(),
      status: savedCampaign.getStatus().getValue(),
      deadline: savedCampaign.getDeadline().toISOString(),
      progressPercentage: savedCampaign.getProgressPercentage(),
      coverImage: savedCampaign.getCoverImage(),
      location: savedCampaign.getLocation(),
      createdAt: savedCampaign.getCreatedAt().toISOString(),
      updatedAt: savedCampaign.getUpdatedAt().toISOString(),
    };
  }
}
