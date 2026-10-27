import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { CreateContributionUseCase } from '../../application/use-cases/create-contribution.use-case';
import { PayContributionUseCase } from '../../application/use-cases/pay-contribution.use-case';
import { ListMyContributionsUseCase } from '../../application/use-cases/list-my-contributions.use-case';
import { GetMyContributionUseCase } from '../../application/use-cases/get-my-contribution.use-case';
import { CancelContributionUseCase } from '../../application/use-cases/cancel-contribution.use-case';
import { GetCampaignSupportSummaryUseCase } from '../../application/use-cases/get-campaign-support-summary.use-case';
import {
  CreateContributionHttpDto,
  ListMyContributionsHttpDto,
  PayContributionHttpDto,
} from './dto/contribution.http-dto';
import { JwtAuthGuard } from '../../../users/infrastructure/guards/jwt-auth.guard';
import { CurrentUser } from '../../../users/infrastructure/decorators/current-user.decorator';

/**
 * Flujo de aporte del patrocinador: elegir, pagar y consultar.
 *
 * No se exige el rol sponsor: un creador tambien puede apoyar campanas
 * ajenas. Lo que si se bloquea, en las reglas de dominio, es aportar a la
 * campana propia.
 */
@Controller('contributions')
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class ContributionController {
  constructor(
    private readonly createContributionUseCase: CreateContributionUseCase,
    private readonly payContributionUseCase: PayContributionUseCase,
    private readonly listMyContributionsUseCase: ListMyContributionsUseCase,
    private readonly getMyContributionUseCase: GetMyContributionUseCase,
    private readonly cancelContributionUseCase: CancelContributionUseCase,
    private readonly getCampaignSupportSummaryUseCase: GetCampaignSupportSummaryUseCase,
  ) {}

  /** Resumen publico de apoyo de una campana, incluidos los cupos tomados. */
  @Get('campaign/:campaignId/summary')
  public async getCampaignSummary(@Param('campaignId', new ParseUUIDPipe()) campaignId: string) {
    return this.getCampaignSupportSummaryUseCase.execute(campaignId);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  public async listMine(
    @Query() query: ListMyContributionsHttpDto,
    @CurrentUser('id') sponsorUserId: string,
  ) {
    return this.listMyContributionsUseCase.execute(sponsorUserId, query);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAuthGuard)
  public async create(
    @Body() dto: CreateContributionHttpDto,
    @CurrentUser('id') sponsorUserId: string,
  ) {
    return this.createContributionUseCase.execute({
      campaignId: dto.campaignId,
      sponsorUserId,
      amount: dto.amount,
      contributionType: dto.contributionType,
      rewardId: dto.rewardId ?? null,
      supporterMessage: dto.supporterMessage ?? null,
      isAnonymous: dto.isAnonymous ?? false,
    });
  }

  @Post(':id/pay')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  public async pay(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: PayContributionHttpDto,
    @CurrentUser('id') sponsorUserId: string,
  ) {
    return this.payContributionUseCase.execute({
      contributionId: id,
      sponsorUserId,
      method: dto.method,
      card: dto.card,
    });
  }

  @Patch(':id/cancel')
  @UseGuards(JwtAuthGuard)
  public async cancel(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser('id') sponsorUserId: string,
  ) {
    return this.cancelContributionUseCase.execute(id, sponsorUserId);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  public async getOne(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser('id') sponsorUserId: string,
  ) {
    return this.getMyContributionUseCase.execute(id, sponsorUserId);
  }
}
