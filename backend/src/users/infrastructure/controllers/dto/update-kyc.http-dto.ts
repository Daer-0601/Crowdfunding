import { IsIn, IsNotEmpty, IsOptional, IsString, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateKycHttpDto {
  @IsNotEmpty({ message: 'El estado KYC es obligatorio.' })
  @IsIn(['pending', 'verified', 'rejected', 'requires_documentation'], {
    message: 'Estado KYC inválido. Valores permitidos: pending, verified, rejected, requires_documentation.',
  })
  kycStatus: 'pending' | 'verified' | 'rejected' | 'requires_documentation';

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsString()
  rejectionReason?: string;
}

export class FilterUsersHttpDto {
  @IsOptional()
  @IsString()
  role?: string;

  @IsOptional()
  @IsString()
  kycStatus?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;
}
