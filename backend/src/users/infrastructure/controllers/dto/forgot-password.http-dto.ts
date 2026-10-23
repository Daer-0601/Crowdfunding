import { IsEmail, IsNotEmpty } from 'class-validator';

export class ForgotPasswordHttpDto {
  @IsEmail({}, { message: 'El formato del correo electrónico no es válido' })
  @IsNotEmpty({ message: 'El correo electrónico es requerido' })
  email!: string;
}
