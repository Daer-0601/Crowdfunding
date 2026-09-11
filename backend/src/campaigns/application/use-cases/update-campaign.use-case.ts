import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CAMPAIGN_REPOSITORY_PORT } from '../ports/campaign.repository.port';
import type { CampaignRepositoryPort } from '../ports/campaign.repository.port';
import type { UpdateCampaignCommand, UpdateCampaignDto } from '../dto/update-campaign.dto';
import type { CampaignResponseDto } from '../dto/campaign-response.dto';
import { toCampaignResponseDto } from '../dto/campaign-mapper';
import type { UpdateCampaignDetails } from '../../domain/entities/campaign.entity';

function toOptionalDate(value: string | Date | null | undefined): Date | null | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (value === null) {
    return null;
  }
  return value instanceof Date ? value : new Date(value);
}

function toDomainChanges(changes: UpdateCampaignDto): UpdateCampaignDetails {
  return {
    ...changes,
    startDate: toOptionalDate(changes.startDate),
    endDate: toOptionalDate(changes.endDate),
  };
}

@Injectable()
export class UpdateCampaignUseCase {
  constructor(
    @Inject(CAMPAIGN_REPOSITORY_PORT)
    private readonly campaignRepository: CampaignRepositoryPort,
  ) {}

  public async execute(command: UpdateCampaignCommand): Promise<CampaignResponseDto> {
    const campaign = await this.campaignRepository.findById(command.campaignId);

    if (!campaign) {
      throw new NotFoundException(`Campaña con ID "${command.campaignId}" no encontrada.`);
    }

    if (!campaign.isOwnedBy(command.authenticatedUserId)) {
      throw new ForbiddenException('No tienes permiso para editar esta campaña.');
    }

    if (!campaign.isEditable()) {
      throw new ConflictException(
        `No se puede editar una campaña en estado "${campaign.getStatus().getValue()}".`,
      );
    }

    campaign.updateDetails(toDomainChanges(command.changes));
    const savedCampaign = await this.campaignRepository.update(campaign);
    return toCampaignResponseDto(savedCampaign);
  }
}
