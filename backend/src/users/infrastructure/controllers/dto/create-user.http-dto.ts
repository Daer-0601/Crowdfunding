import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsByteLength,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { UserValidationRules } from '../../../domain/rules/user-validation.rules';
import { IsValidDocumentId, IsValidPhone } from './identity-validators';

export class CreateUserHttpDto {
  @IsEmail({}, { message: 'El correo electrónico no es válido.' })
  @IsNotEmpty({ message: 'El correo electrónico es obligatorio.' })
  email: string;

  @IsString({ message: 'La contraseña debe ser una cadena de texto.' })
  @IsNotEmpty({ message: 'La contraseña es obligatoria.' })
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres.' })
  @IsByteLength(0, 72, { message: 'La contraseña no puede superar 72 bytes.' })
  password: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? UserValidationRules.normalizeFullName(value) : value,
  )
  @IsString({ message: 'El nombre completo debe ser una cadena de texto.' })
  @IsNotEmpty({ message: 'El nombre completo es obligatorio.' })
  @MinLength(UserValidationRules.MIN_NAME_LENGTH, {
    message: `El nombre completo debe tener al menos ${UserValidationRules.MIN_NAME_LENGTH} caracteres.`,
  })
  @MaxLength(UserValidationRules.MAX_NAME_LENGTH, {
    message: `El nombre completo no puede exceder ${UserValidationRules.MAX_NAME_LENGTH} caracteres.`,
  })
  @Matches(UserValidationRules.FULL_NAME_PATTERN, {
    message: UserValidationRules.FULL_NAME_FORMAT_MESSAGE,
  })
  fullName: string;

  @IsOptional()
  @IsString()
  @IsIn(['admin', 'creator', 'sponsor'], { message: 'El rol debe ser "admin", "creator" o "sponsor".' })
  role?: 'admin' | 'creator' | 'sponsor';

  @IsOptional()
  @IsString({ message: 'El teléfono debe ser texto.' })
  @IsValidPhone()
  phone?: string;

  @IsOptional()
  @IsString()
  avatarUrl?: string;

  @IsOptional()
  @IsString({ message: 'El número de documento debe ser texto.' })
  @MaxLength(40, { message: 'El número de documento es demasiado largo.' })
  @IsValidDocumentId()
  documentId?: string;

  @IsOptional()
  @IsString({ message: 'El tipo de documento debe ser texto.' })
  @IsIn(['CI', 'NIT', 'PASSPORT', 'FOREIGN'], { message: 'El tipo de documento no es válido.' })
  documentType?: string;

  @IsOptional()
  @IsString({ message: 'El nombre de la organización debe ser texto.' })
  @MaxLength(120, { message: 'El nombre de la organización no puede exceder los 120 caracteres.' })
  organizationName?: string;

  @IsOptional()
  @IsString()
  @IsIn(['pending', 'verified', 'rejected', 'requires_documentation'])
  kycStatus?: 'pending' | 'verified' | 'rejected' | 'requires_documentation';
}
