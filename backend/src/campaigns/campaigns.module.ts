import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { CAMPAIGN_REPOSITORY_PORT } from './application/ports/campaign.repository.port';
import { PrismaCampaignRepository } from './infrastructure/persistence/prisma-campaign.repository';
import { CreateCampaignUseCase } from './application/use-cases/create-campaign.use-case';
import { UpdateCampaignUseCase } from './application/use-cases/update-campaign.use-case';
import { GetCampaignByIdUseCase } from './application/use-cases/get-campaign-by-id.use-case';
import { GetCampaignsUseCase } from './application/use-cases/get-campaigns.use-case';
import { CampaignController } from './infrastructure/controllers/campaign.controller';

@Module({
  imports: [UsersModule],
  controllers: [CampaignController],
  providers: [
    {
      provide: CAMPAIGN_REPOSITORY_PORT,
      useClass: PrismaCampaignRepository,
    },
    CreateCampaignUseCase,
    UpdateCampaignUseCase,
    GetCampaignByIdUseCase,
    GetCampaignsUseCase,
  ],
  exports: [
    CAMPAIGN_REPOSITORY_PORT,
    CreateCampaignUseCase,
    UpdateCampaignUseCase,
    GetCampaignByIdUseCase,
    GetCampaignsUseCase,
  ],
})
export class CampaignsModule {}
