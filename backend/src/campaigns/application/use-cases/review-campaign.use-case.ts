import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CAMPAIGN_REPOSITORY_PORT } from '../ports/campaign.repository.port';
import type { CampaignRepositoryPort } from '../ports/campaign.repository.port';
import type { CampaignResponseDto } from '../dto/campaign-response.dto';
import { toCampaignResponseDto } from '../dto/campaign-mapper';

type AdminReviewAction = 'approve' | 'reject' | 'request_changes';

@Injectable()
export class ReviewCampaignUseCase {
  constructor(
    @Inject(CAMPAIGN_REPOSITORY_PORT)
    private readonly campaignRepository: CampaignRepositoryPort,
  ) {}

  public async execute(
    campaignId: string,
    action: AdminReviewAction,
  ): Promise<CampaignResponseDto> {
    const campaign = await this.campaignRepository.findById(campaignId);

    if (!campaign) {
      throw new NotFoundException(`Campaña con ID "${campaignId}" no encontrada.`);
    }

    try {
      if (action === 'approve') {
        campaign.approve();
      } else if (action === 'reject') {
        campaign.reject();
      } else {
        campaign.requestChanges();
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Acción de revisión no permitida.';
      throw new ConflictException(message);
    }

    const saved = await this.campaignRepository.update(campaign);
    return toCampaignResponseDto(saved);
  }
}
