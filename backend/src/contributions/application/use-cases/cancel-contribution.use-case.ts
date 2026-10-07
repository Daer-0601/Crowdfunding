import { ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  CONTRIBUTION_REPOSITORY_PORT,
  type ContributionRepositoryPort,
  type ContributionView,
} from '../ports/contribution.repository.port';

/**
 * El patrocinador abandona un checkout a medias. Cancelar libera el cupo de la
 * recompensa, que se cuenta sobre los aportes pendientes y confirmados.
 */
@Injectable()
export class CancelContributionUseCase {
  constructor(
    @Inject(CONTRIBUTION_REPOSITORY_PORT)
    private readonly contributionRepository: ContributionRepositoryPort,
  ) {}

  public async execute(id: string, sponsorUserId: string): Promise<ContributionView> {
    const contribution = await this.contributionRepository.findById(id);
    if (!contribution) {
      throw new NotFoundException('Aporte no encontrado');
    }
    if (contribution.sponsorUserId !== sponsorUserId) {
      throw new ForbiddenException('Este aporte no te pertenece');
    }

    return this.contributionRepository.cancel(id);
  }
}
