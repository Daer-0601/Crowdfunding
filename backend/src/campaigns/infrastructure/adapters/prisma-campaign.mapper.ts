import { Campaign as PrismaCampaignModel, CampaignStatus as PrismaCampaignStatus } from '@prisma/client';
import { Campaign } from '../../domain/entities/campaign.entity';
import { CampaignStatus, CampaignStatusType } from '../../domain/value-objects/campaign-status.vo';
import { CampaignResponseDto } from '../../application/dto/campaign-response.dto';

export class PrismaCampaignMapper {
  public static toDomain(raw: PrismaCampaignModel): Campaign {
    const statusVo = CampaignStatus.fromString(raw.status);

    return Campaign.reconstitute({
      id: raw.id,
      title: raw.title,
      description: raw.description,
      category: raw.category,
      targetAmount: raw.targetAmount,
      currentAmount: raw.currentAmount,
      creatorId: raw.creatorId,
      status: statusVo,
      deadline: raw.deadline,
      coverImage: raw.coverImage,
      location: raw.location,
      createdAt: raw.createdAt,
      updatedAt: raw.updatedAt,
    });
  }

  public static toPersistence(campaign: Campaign): {
    id: string;
    title: string;
    description: string;
    category: string;
    targetAmount: number;
    currentAmount: number;
    creatorId: string;
    status: PrismaCampaignStatus;
    deadline: Date;
    coverImage: string | null;
    location: string | null;
    createdAt: Date;
    updatedAt: Date;
  } {
    return {
      id: campaign.getId(),
      title: campaign.getTitle(),
      description: campaign.getDescription(),
      category: campaign.getCategory(),
      targetAmount: campaign.getTargetAmount(),
      currentAmount: campaign.getCurrentAmount(),
      creatorId: campaign.getCreatorId(),
      status: campaign.getStatus().getValue() as PrismaCampaignStatus,
      deadline: campaign.getDeadline(),
      coverImage: campaign.getCoverImage(),
      location: campaign.getLocation(),
      createdAt: campaign.getCreatedAt(),
      updatedAt: campaign.getUpdatedAt(),
    };
  }

  public static toResponseDto(campaign: Campaign): CampaignResponseDto {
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
