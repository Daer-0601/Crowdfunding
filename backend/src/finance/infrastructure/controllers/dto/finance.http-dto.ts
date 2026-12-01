import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class PaginationHttpDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10000, { message: 'La página solicitada no es válida.' })
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100, { message: 'Se pueden pedir como máximo 100 registros por página.' })
  limit?: number;
}

export class ListPaymentsHttpDto extends PaginationHttpDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @IsOptional()
  @IsIn([
    'pending',
    'processing',
    'confirmed',
    'expired',
    'failed',
    'refund_pending',
    'refunded',
    'refund_failed',
    'cancelled',
  ])
  status?: string;
}

export class ListDiscrepanciesHttpDto {
  @IsOptional()
  @IsIn(['pending', 'resolved', 'ignored'])
  status?: string;
}

export class ResolveDiscrepancyHttpDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class ListDisbursementsHttpDto extends PaginationHttpDto {
  @IsOptional()
  @IsIn(['pending', 'approved', 'processing', 'completed', 'failed', 'rejected'])
  status?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;
}

export class ReviewDisbursementHttpDto {
  @IsIn(['approved', 'rejected', 'completed'])
  decision!: 'approved' | 'rejected' | 'completed';

  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}

export class ListDisputesHttpDto extends PaginationHttpDto {
  @IsOptional()
  @IsIn(['open', 'in_review', 'resolved', 'rejected'])
  status?: string;
}

export class ReplyDisputeHttpDto {
  @IsString()
  @MaxLength(2000)
  body!: string;
}

export class ResolveDisputeHttpDto {
  @IsIn(['resolved', 'in_review'])
  decision!: 'resolved' | 'in_review';

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  resolution?: string;
}
