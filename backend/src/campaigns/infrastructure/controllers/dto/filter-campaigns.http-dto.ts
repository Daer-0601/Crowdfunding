import { IsOptional, IsString } from 'class-validator';

export class FilterCampaignsHttpDto {
  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  ownerUserId?: string;
}
