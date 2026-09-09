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

export class CreateCampaignHttpDto {
  @IsString({ message: 'El título debe ser una cadena de texto.' })
  @IsNotEmpty({ message: 'El título es obligatorio.' })
  @MinLength(5, { message: 'El título debe tener al menos 5 caracteres.' })
  @MaxLength(150, { message: 'El título no puede exceder 150 caracteres.' })
  title: string;

  @IsString({ message: 'La descripción debe ser una cadena de texto.' })
  @IsNotEmpty({ message: 'La descripción es obligatoria.' })
  @MinLength(20, { message: 'La descripción debe tener al menos 20 caracteres.' })
  description: string;

  @IsString({ message: 'La categoría debe ser una cadena de texto.' })
  @IsNotEmpty({ message: 'La categoría es obligatoria.' })
  @IsIn(
    ['reforestacion', 'energia-renovable', 'conservacion', 'reciclaje', 'agricultura-sostenible'],
    { message: 'Categoría ecológica no permitida.' },
  )
  category: string;

  @IsNumber({}, { message: 'La meta de recaudación debe ser un número.' })
  @Min(10, { message: 'La meta mínima de recaudación es de €10.' })
  targetAmount: number;

  @IsString({ message: 'El ID del creador debe ser una cadena.' })
  @IsNotEmpty({ message: 'El ID del creador es obligatorio.' })
  creatorId: string;

  @IsDateString({}, { message: 'La fecha límite debe ser una fecha ISO-8601 válida.' })
  @IsNotEmpty({ message: 'La fecha límite es obligatoria.' })
  deadline: string;

  @IsOptional()
  @IsString({ message: 'La URL de la imagen debe ser una cadena de texto.' })
  coverImage?: string;

  @IsOptional()
  @IsString({ message: 'La ubicación debe ser una cadena de texto.' })
  location?: string;
}
