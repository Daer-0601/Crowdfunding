import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { CreateCampaignUseCase } from '../../application/use-cases/create-campaign.use-case';
import { UpdateCampaignUseCase } from '../../application/use-cases/update-campaign.use-case';
import { GetCampaignByIdUseCase } from '../../application/use-cases/get-campaign-by-id.use-case';
import { GetCampaignsUseCase } from '../../application/use-cases/get-campaigns.use-case';
import type { CreateCampaignDto } from '../../application/dto/create-campaign.dto';
import type { UpdateCampaignCommand } from '../../application/dto/update-campaign.dto';
import { CampaignResponseDto } from '../../application/dto/campaign-response.dto';
import { CreateCampaignHttpDto } from './dto/create-campaign.http-dto';
import { UpdateCampaignHttpDto } from './dto/update-campaign.http-dto';
import { FilterCampaignsHttpDto } from './dto/filter-campaigns.http-dto';
import { JwtAuthGuard } from '../../../users/infrastructure/guards/jwt-auth.guard';
import { RolesGuard } from '../../../users/infrastructure/guards/roles.guard';
import { Roles } from '../../../users/infrastructure/decorators/roles.decorator';
import { CurrentUser } from '../../../users/infrastructure/decorators/current-user.decorator';

@Controller('campaigns')
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class CampaignController {
  constructor(
    private readonly createCampaignUseCase: CreateCampaignUseCase,
    private readonly updateCampaignUseCase: UpdateCampaignUseCase,
    private readonly getCampaignByIdUseCase: GetCampaignByIdUseCase,
    private readonly getCampaignsUseCase: GetCampaignsUseCase,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('creator')
  public async create(
    @Body() dto: CreateCampaignHttpDto,
    @CurrentUser('id') userId: string,
  ): Promise<CampaignResponseDto> {
    const command: CreateCampaignDto = {
      ...dto,
      ownerUserId: userId,
    };
    return this.createCampaignUseCase.execute(command);
  }

  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('creator')
  public async update(
    @Param('id') campaignId: string,
    @Body() dto: UpdateCampaignHttpDto,
    @CurrentUser('id') userId: string,
  ): Promise<CampaignResponseDto> {
    const command: UpdateCampaignCommand = {
      campaignId,
      authenticatedUserId: userId,
      changes: dto,
    };
    return this.updateCampaignUseCase.execute(command);
  }

  @Get()
  public async findAll(
    @Query() query: FilterCampaignsHttpDto,
  ): Promise<CampaignResponseDto[]> {
    return this.getCampaignsUseCase.execute(query);
  }

  @Get('owner/:ownerUserId')
  public async findByOwner(
    @Param('ownerUserId') ownerUserId: string,
  ): Promise<CampaignResponseDto[]> {
    return this.getCampaignsUseCase.execute({ ownerUserId });
  }

  @Get(':id')
  public async findById(@Param('id') id: string): Promise<CampaignResponseDto> {
    return this.getCampaignByIdUseCase.execute(id);
  }
}
