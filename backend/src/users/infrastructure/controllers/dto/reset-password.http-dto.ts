import { IsByteLength, IsString, Matches, MaxLength, MinLength } from 'class-validator';
export class ResetPasswordHttpDto {
  @IsString()
  @Matches(/^[a-f0-9]{64}$/, { message: 'El enlace de recuperación no es válido.' })
  token: string;

  @IsString()
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres.' })
  @MaxLength(72)
  @IsByteLength(0, 72)
  password: string;
}
