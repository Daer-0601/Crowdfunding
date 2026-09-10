import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './shared/persistence/prisma.module';
import { UsersModule } from './users/users.module';
import { CampaignsModule } from './campaigns/campaigns.module';

@Module({
  imports: [PrismaModule, UsersModule, CampaignsModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
