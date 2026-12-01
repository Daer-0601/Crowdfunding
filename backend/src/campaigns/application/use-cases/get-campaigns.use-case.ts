import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { CAMPAIGN_REPOSITORY_PORT } from '../ports/campaign.repository.port';
import type { CampaignRepositoryPort } from '../ports/campaign.repository.port';
import type { FilterCampaignsDto, PaginatedCampaignsDto } from '../dto/filter-campaigns.dto';
import type { CampaignResponseDto } from '../dto/campaign-response.dto';
import { toCampaignResponseDto } from '../dto/campaign-mapper';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 24;
const MAX_LIMIT = 48;

@Injectable()
export class GetCampaignsUseCase {
  constructor(
    @Inject(CAMPAIGN_REPOSITORY_PORT)
    private readonly campaignRepository: CampaignRepositoryPort,
  ) {}

  public async execute(
    filter?: FilterCampaignsDto,
  ): Promise<PaginatedCampaignsDto<CampaignResponseDto>> {
    const page = filter?.page ?? DEFAULT_PAGE;
    const limit = filter?.limit ?? DEFAULT_LIMIT;
    if (!Number.isInteger(page) || page < 1) {
      throw new BadRequestException('La pagina debe ser un entero mayor o igual a 1.');
    }
    if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
      throw new BadRequestException(`El limite debe estar entre 1 y ${MAX_LIMIT}.`);
    }

    const result = await this.campaignRepository.findPage({
      category: filter?.category,
      status: filter?.status,
      ownerUserId: filter?.ownerUserId,
      page,
      limit,
    });

    return {
      items: result.items.map(toCampaignResponseDto),
      total: result.total,
      page: result.page,
      limit: result.limit,
    };
  }
}
