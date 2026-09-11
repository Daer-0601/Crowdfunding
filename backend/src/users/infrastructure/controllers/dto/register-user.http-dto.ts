import { IsEmail, IsIn, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';

export class RegisterUserHttpDto {
  @IsEmail({}, { message: 'El correo electrónico no es válido.' })
  @IsNotEmpty({ message: 'El correo electrónico es obligatorio.' })
  email: string;

  @IsString({ message: 'La contraseña debe ser una cadena de texto.' })
  @IsNotEmpty({ message: 'La contraseña es obligatoria.' })
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres.' })
  password: string;

  @IsString({ message: 'El nombre completo debe ser una cadena de texto.' })
  @IsNotEmpty({ message: 'El nombre completo es obligatorio.' })
  @MinLength(2, { message: 'El nombre completo debe tener al menos 2 caracteres.' })
  fullName: string;

  @IsOptional()
  @IsString()
  @IsIn(['creator', 'sponsor'], { message: 'El rol debe ser "creator" o "sponsor".' })
  role?: 'creator' | 'sponsor';

  @IsOptional()
  @IsString()
  phone?: string;
}
