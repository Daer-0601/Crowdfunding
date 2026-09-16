import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CAMPAIGN_REPOSITORY_PORT } from '../ports/campaign.repository.port';
import type { CampaignRepositoryPort } from '../ports/campaign.repository.port';
import type { CampaignResponseDto } from '../dto/campaign-response.dto';
import { toCampaignResponseDto } from '../dto/campaign-mapper';

@Injectable()
export class SubmitCampaignForReviewUseCase {
  constructor(
    @Inject(CAMPAIGN_REPOSITORY_PORT)
    private readonly campaignRepository: CampaignRepositoryPort,
  ) {}

  public async execute(
    campaignId: string,
    authenticatedUserId: string,
  ): Promise<CampaignResponseDto> {
    const campaign = await this.campaignRepository.findById(campaignId);

    if (!campaign) {
      throw new NotFoundException(`Campaña con ID "${campaignId}" no encontrada.`);
    }

    if (!campaign.isOwnedBy(authenticatedUserId)) {
      throw new ForbiddenException('No tienes permiso para enviar esta campaña a revisión.');
    }

    try {
      campaign.submitForReview();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'No se pudo enviar a revisión.';
      throw new ConflictException(message);
    }

    const saved = await this.campaignRepository.update(campaign);
    return toCampaignResponseDto(saved);
  }
}
