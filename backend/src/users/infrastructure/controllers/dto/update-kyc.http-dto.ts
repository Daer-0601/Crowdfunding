import { IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class UpdateKycHttpDto {
  @IsNotEmpty({ message: 'El estado KYC es obligatorio.' })
  @IsIn(['pending', 'verified', 'rejected', 'requires_documentation'], {
    message: 'Estado KYC inválido. Valores permitidos: pending, verified, rejected, requires_documentation.',
  })
  kycStatus: 'pending' | 'verified' | 'rejected' | 'requires_documentation';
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
  search?: string;
}
