import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { CONTRIBUTION_REPOSITORY_PORT } from './application/ports/contribution.repository.port';
import { PAYMENT_GATEWAY_PORT } from './application/ports/payment-gateway.port';
import { PrismaContributionRepository } from './infrastructure/persistence/prisma-contribution.repository';
import { createConfiguredPaymentGateway } from './infrastructure/adapters/simulated-payment.gateway';
import { CreateContributionUseCase } from './application/use-cases/create-contribution.use-case';
import { PayContributionUseCase } from './application/use-cases/pay-contribution.use-case';
import { ListMyContributionsUseCase } from './application/use-cases/list-my-contributions.use-case';
import { GetMyContributionUseCase } from './application/use-cases/get-my-contribution.use-case';
import { CancelContributionUseCase } from './application/use-cases/cancel-contribution.use-case';
import { GetCampaignSupportSummaryUseCase } from './application/use-cases/get-campaign-support-summary.use-case';
import { ContributionController } from './infrastructure/controllers/contribution.controller';

@Module({
  imports: [UsersModule],
  controllers: [ContributionController],
  providers: [
    {
      provide: CONTRIBUTION_REPOSITORY_PORT,
      useClass: PrismaContributionRepository,
    },
    {
      // Cuando exista una pasarela real, se cambia solo este adaptador.
      provide: PAYMENT_GATEWAY_PORT,
      useFactory: createConfiguredPaymentGateway,
    },
    CreateContributionUseCase,
    PayContributionUseCase,
    ListMyContributionsUseCase,
    GetMyContributionUseCase,
    CancelContributionUseCase,
    GetCampaignSupportSummaryUseCase,
  ],
  exports: [CONTRIBUTION_REPOSITORY_PORT],
})
export class ContributionsModule {}
