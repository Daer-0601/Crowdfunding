import { Injectable } from '@nestjs/common';
import {
  Campaign as PrismaCampaignModel,
  campaign_category as PrismaCampaignCategory,
  campaign_status as PrismaCampaignStatus,
} from '@prisma/client';
import { PrismaService } from '../../../shared/persistence/prisma.service';
import { Campaign } from '../../domain/entities/campaign.entity';
import {
  CampaignFilterCriteria,
  CampaignRepositoryPort,
} from '../../application/ports/campaign.repository.port';
import { PrismaCampaignMapper } from '../adapters/prisma-campaign.mapper';

@Injectable()
export class PrismaCampaignRepository implements CampaignRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  public async save(campaign: Campaign): Promise<Campaign> {
    const data = PrismaCampaignMapper.toPersistence(campaign);

    const record = await this.prisma.campaign.create({
      data,
    });

    return PrismaCampaignMapper.toDomain(record);
  }

  public async findById(id: string): Promise<Campaign | null> {
    const record = await this.prisma.campaign.findUnique({
      where: { id },
    });

    if (!record) {
      return null;
    }

    return PrismaCampaignMapper.toDomain(record);
  }

  public async findAll(criteria?: CampaignFilterCriteria): Promise<Campaign[]> {
    const where: {
      category?: PrismaCampaignCategory;
      status?: PrismaCampaignStatus;
      owner_user_id?: string;
    } = {};

    if (criteria?.category) {
      where.category = criteria.category.toLowerCase().trim() as PrismaCampaignCategory;
    }
    if (criteria?.status) {
      where.status = criteria.status.toLowerCase() as PrismaCampaignStatus;
    }
    if (criteria?.creatorId) {
      where.owner_user_id = criteria.creatorId;
    }

    const records = await this.prisma.campaign.findMany({
      where,
      orderBy: { created_at: 'desc' },
    });

    return records.map((record: PrismaCampaignModel) => PrismaCampaignMapper.toDomain(record));
  }

  public async findByCreatorId(creatorId: string): Promise<Campaign[]> {
    const records = await this.prisma.campaign.findMany({
      where: { owner_user_id: creatorId },
      orderBy: { created_at: 'desc' },
    });

    return records.map((record: PrismaCampaignModel) => PrismaCampaignMapper.toDomain(record));
  }

  public async update(campaign: Campaign): Promise<Campaign> {
    const data = PrismaCampaignMapper.toPersistence(campaign);

    const record = await this.prisma.campaign.update({
      where: { id: campaign.getId() },
      data,
    });

    return PrismaCampaignMapper.toDomain(record);
  }

  public async delete(id: string): Promise<void> {
    await this.prisma.campaign.delete({
      where: { id },
    });
  }
}
