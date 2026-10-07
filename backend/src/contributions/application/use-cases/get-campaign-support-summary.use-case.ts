import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  CONTRIBUTION_REPOSITORY_PORT,
  type CampaignSupportSummary,
  type ContributionRepositoryPort,
} from '../ports/contribution.repository.port';

/**
 * Totales publicos de apoyo de una campana: cuantos patrocinadores la apoyan,
 * cuanto se confirmo y cuantos cupos lleva tomada cada recompensa.
 *
 * El conteo de cupos vive aqui a proposito: los cupos se consumen con los
 * aportes, asi que mantener un contador aparte en la tabla de recompensas
 * crearia una segunda fuente de verdad que se puede desincronizar.
 */
@Injectable()
export class GetCampaignSupportSummaryUseCase {
  constructor(
    @Inject(CONTRIBUTION_REPOSITORY_PORT)
    private readonly contributionRepository: ContributionRepositoryPort,
  ) {}

  public async execute(campaignId: string): Promise<CampaignSupportSummary> {
    const campaign = await this.contributionRepository.findCampaignForCheckout(campaignId);
    if (!campaign) {
      throw new NotFoundException('Campana no encontrada');
    }

    return this.contributionRepository.getCampaignSupportSummary(campaignId);
  }
}
