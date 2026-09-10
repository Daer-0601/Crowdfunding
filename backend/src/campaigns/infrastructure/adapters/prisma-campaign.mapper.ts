import {
  Campaign as PrismaCampaignModel,
  campaign_category as PrismaCampaignCategory,
  campaign_status as PrismaCampaignStatus,
} from '@prisma/client';
import { Campaign } from '../../domain/entities/campaign.entity';
import { CampaignStatus } from '../../domain/value-objects/campaign-status.vo';
import { CampaignResponseDto } from '../../application/dto/campaign-response.dto';

export class PrismaCampaignMapper {
  public static toDomain(raw: PrismaCampaignModel): Campaign {
    const statusVo = CampaignStatus.fromString(raw.status);

    return Campaign.reconstitute({
      id: raw.id,
      title: raw.title,
      description: raw.short_summary || raw.problem || '',
      category: raw.category,
      targetAmount: Number(raw.goal_amount),
      currentAmount: Number(raw.current_amount),
      creatorId: raw.owner_user_id,
      status: statusVo,
      deadline: raw.end_date || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      coverImage: raw.cover_image_url,
      location: raw.location,
      createdAt: raw.created_at,
      updatedAt: raw.updated_at,
    });
  }

  public static toPersistence(campaign: Campaign): {
    id: string;
    title: string;
    slug: string;
    short_summary: string;
    category: PrismaCampaignCategory;
    goal_amount: number;
    current_amount: number;
    currency: string;
    campaign_type: 'donation';
    funding_model: 'flexible';
    owner_user_id: string;
    status: PrismaCampaignStatus;
    end_date: Date;
    cover_image_url: string | null;
    location: string | null;
    created_at: Date;
    updated_at: Date;
  } {
    const slug =
      campaign
        .getTitle()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '') +
      '-' +
      campaign.getId().substring(0, 8);

    const categoryMap: Record<string, PrismaCampaignCategory> = {
      reforestacion: 'ambiental',
      'energia-renovable': 'ambiental',
      conservacion: 'ambiental',
      reciclaje: 'productivo',
      'agricultura-sostenible': 'productivo',
      social: 'social',
      ambiental: 'ambiental',
      productivo: 'productivo',
      educacion: 'educacion',
      salud: 'salud',
      cultura: 'cultura',
      otro: 'otro',
    };

    const mappedCategory = categoryMap[campaign.getCategory()] || 'ambiental';

    return {
      id: campaign.getId(),
      title: campaign.getTitle(),
      slug,
      short_summary: campaign.getDescription(),
      category: mappedCategory,
      goal_amount: campaign.getTargetAmount(),
      current_amount: campaign.getCurrentAmount(),
      currency: 'BOB',
      campaign_type: 'donation',
      funding_model: 'flexible',
      owner_user_id: campaign.getCreatorId(),
      status: 'pending_review' as PrismaCampaignStatus,
      end_date: campaign.getDeadline(),
      cover_image_url: campaign.getCoverImage(),
      location: campaign.getLocation(),
      created_at: campaign.getCreatedAt(),
      updated_at: campaign.getUpdatedAt(),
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
