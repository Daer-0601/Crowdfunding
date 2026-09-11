import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Query,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { GetUserByIdUseCase } from '../../application/use-cases/get-user-by-id.use-case';
import { GetUsersUseCase } from '../../application/use-cases/get-users.use-case';
import { UpdateKycStatusUseCase } from '../../application/use-cases/update-kyc-status.use-case';
import { UpdateKycHttpDto, FilterUsersHttpDto } from './dto/update-kyc.http-dto';
import { UserResponseDto } from '../../application/dto/user-response.dto';
import { PaginatedUsersResponseDto } from '../../application/dto/update-kyc.dto';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { RolesGuard } from '../guards/roles.guard';
import { Roles } from '../decorators/roles.decorator';
import { CurrentUser } from '../decorators/current-user.decorator';

@Controller('users')
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class UserController {
  constructor(
    private readonly getUserByIdUseCase: GetUserByIdUseCase,
    private readonly getUsersUseCase: GetUsersUseCase,
    private readonly updateKycStatusUseCase: UpdateKycStatusUseCase,
  ) {}

  @Get('me')
  @UseGuards(JwtAuthGuard)
  public async getProfile(@CurrentUser('id') userId: string): Promise<UserResponseDto> {
    return this.getUserByIdUseCase.execute(userId);
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  public async findAll(@Query() query: FilterUsersHttpDto): Promise<PaginatedUsersResponseDto> {
    return this.getUsersUseCase.execute(query);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  public async findById(@Param('id') id: string): Promise<UserResponseDto> {
    return this.getUserByIdUseCase.execute(id);
  }

  @Patch(':id/kyc-status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  public async updateKyc(
    @Param('id') id: string,
    @Body() dto: UpdateKycHttpDto,
  ): Promise<UserResponseDto> {
    return this.updateKycStatusUseCase.execute(id, dto);
  }
}
