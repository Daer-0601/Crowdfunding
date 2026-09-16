import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class SubmitKycHttpDto {
  @IsNotEmpty({ message: 'El número de documento es obligatorio.' })
  @IsString({ message: 'El número de documento debe ser una cadena de texto.' })
  documentId: string;

  @IsNotEmpty({ message: 'El tipo de documento es obligatorio.' })
  @IsString({ message: 'El tipo de documento debe ser una cadena de texto.' })
  documentType: string;

  @IsOptional()
  @IsString({ message: 'El nombre de la organización debe ser texto.' })
  organizationName?: string;

  @IsOptional()
  @IsString({ message: 'El teléfono debe ser texto.' })
  phone?: string;

  @IsNotEmpty({ message: 'La imagen frontal del documento es obligatoria.' })
  @IsString({ message: 'La URL o imagen del documento frontal debe ser texto.' })
  documentFrontUrl: string;

  @IsOptional()
  @IsString({ message: 'La URL o imagen del documento posterior debe ser texto.' })
  documentBackUrl?: string;
}
