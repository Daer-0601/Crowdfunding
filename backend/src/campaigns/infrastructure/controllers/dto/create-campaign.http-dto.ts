import {
  IsDateString,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

/** Limites de texto de la campana (antes sin limite en el backend). */
export const CAMPAIGN_SUMMARY_MAX_LENGTH = 160;
export const CAMPAIGN_LOCATION_MAX_LENGTH = 120;
export const CAMPAIGN_STORY_MAX_LENGTH = 2000;

export class CreateCampaignHttpDto {
  @IsString({ message: 'El título debe ser una cadena de texto.' })
  @IsNotEmpty({ message: 'El título es obligatorio.' })
  @MinLength(5, { message: 'El título debe tener al menos 5 caracteres.' })
  @MaxLength(150, { message: 'El título no puede exceder 150 caracteres.' })
  title: string;

  @IsString({ message: 'La categoría debe ser una cadena de texto.' })
  @IsNotEmpty({ message: 'La categoría es obligatoria.' })
  @IsIn(['social', 'ambiental', 'productivo', 'educacion', 'salud', 'cultura', 'otro'], {
    message: 'Categoría no permitida.',
  })
  category: string;

  @IsString({ message: 'El tipo de campaña debe ser una cadena de texto.' })
  @IsNotEmpty({ message: 'El tipo de campaña es obligatorio.' })
  @IsIn(['donation', 'reward', 'presale'], {
    message: 'Tipo de campaña no permitido.',
  })
  campaignType: string;

  @IsString({ message: 'El modelo de financiamiento debe ser una cadena de texto.' })
  @IsNotEmpty({ message: 'El modelo de financiamiento es obligatorio.' })
  @IsIn(['flexible', 'all_or_nothing'], {
    message: 'Modelo de financiamiento no permitido.',
  })
  fundingModel: string;

  @IsNumber({}, { message: 'La meta de recaudación debe ser un número.' })
  @Min(10, { message: 'La meta mínima de recaudación es de 10 BOB.' })
  goalAmount: number;

  @IsOptional()
  @IsUUID('4', { message: 'El ID de organización debe ser un UUID válido.' })
  organizationId?: string;

  @IsOptional()
  @IsString({ message: 'El resumen debe ser una cadena de texto.' })
  @MinLength(20, { message: 'El resumen debe tener al menos 20 caracteres.' })
  @MaxLength(CAMPAIGN_SUMMARY_MAX_LENGTH, { message: `El resumen no puede exceder ${CAMPAIGN_SUMMARY_MAX_LENGTH} caracteres.` })
  shortSummary?: string;

  @IsOptional()
  @IsString({ message: 'La URL de la imagen debe ser una cadena de texto.' })
  coverImageUrl?: string;

  @IsOptional()
  @IsString({ message: 'La ubicación debe ser una cadena de texto.' })
  @MaxLength(CAMPAIGN_LOCATION_MAX_LENGTH, { message: `La ubicación no puede exceder ${CAMPAIGN_LOCATION_MAX_LENGTH} caracteres.` })
  location?: string;

  @IsOptional()
  @IsString({ message: 'La moneda debe ser una cadena de texto.' })
  currency?: string;

  @IsOptional()
  @IsDateString({}, { message: 'La fecha de inicio debe ser una fecha ISO-8601 válida.' })
  startDate?: string;

  @IsOptional()
  @IsDateString({}, { message: 'La fecha de cierre debe ser una fecha ISO-8601 válida.' })
  endDate?: string;

  @IsOptional()
  @IsString({ message: 'El problema debe ser texto.' })
  @MaxLength(CAMPAIGN_STORY_MAX_LENGTH, { message: `El problema no puede exceder ${CAMPAIGN_STORY_MAX_LENGTH} caracteres.` })
  problem?: string;

  @IsOptional()
  @IsString({ message: 'La solución debe ser texto.' })
  @MaxLength(CAMPAIGN_STORY_MAX_LENGTH, { message: `La solución no puede exceder ${CAMPAIGN_STORY_MAX_LENGTH} caracteres.` })
  solution?: string;

  @IsOptional()
  @IsString({ message: 'Los beneficiarios debe ser texto.' })
  @MaxLength(CAMPAIGN_STORY_MAX_LENGTH, { message: `Los beneficiarios no puede exceder ${CAMPAIGN_STORY_MAX_LENGTH} caracteres.` })
  beneficiaries?: string;

  @IsOptional()
  @IsString({ message: 'El impacto esperado debe ser texto.' })
  @MaxLength(CAMPAIGN_STORY_MAX_LENGTH, { message: `El impacto esperado no puede exceder ${CAMPAIGN_STORY_MAX_LENGTH} caracteres.` })
  expectedImpact?: string;

  @IsOptional()
  @IsString({ message: 'Los indicadores de impacto debe ser texto.' })
  @MaxLength(CAMPAIGN_STORY_MAX_LENGTH, { message: `Los indicadores de impacto no puede exceder ${CAMPAIGN_STORY_MAX_LENGTH} caracteres.` })
  impactIndicators?: string;
}
