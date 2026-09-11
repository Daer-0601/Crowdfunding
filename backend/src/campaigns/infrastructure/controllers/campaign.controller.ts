import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { CreateCampaignUseCase } from '../../application/use-cases/create-campaign.use-case';
import { GetCampaignByIdUseCase } from '../../application/use-cases/get-campaign-by-id.use-case';
import { GetCampaignsUseCase } from '../../application/use-cases/get-campaigns.use-case';
import { CreateCampaignHttpDto } from './dto/create-campaign.http-dto';
import { FilterCampaignsHttpDto } from './dto/filter-campaigns.http-dto';
import { CampaignResponseDto } from '../../application/dto/campaign-response.dto';

@Controller('campaigns')
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class CampaignController {
  constructor(
    private readonly createCampaignUseCase: CreateCampaignUseCase,
    private readonly getCampaignByIdUseCase: GetCampaignByIdUseCase,
    private readonly getCampaignsUseCase: GetCampaignsUseCase,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  public async create(
    @Body() dto: CreateCampaignHttpDto,
  ): Promise<CampaignResponseDto> {
    return this.createCampaignUseCase.execute(dto);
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
