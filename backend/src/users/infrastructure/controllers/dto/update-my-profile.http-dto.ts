import { IsByteLength, IsOptional, IsString, Length, MaxLength, ValidateIf } from 'class-validator';
import { UserValidationRules } from '../../../domain/rules/user-validation.rules';
import { IsValidPhone } from './identity-validators';
export class UpdateMyProfileHttpDto {
  @IsOptional() @IsString() @Length(UserValidationRules.MIN_NAME_LENGTH, UserValidationRules.MAX_NAME_LENGTH)
  fullName?: string;
  @ValidateIf((dto: UpdateMyProfileHttpDto) => Boolean(dto.phone))
  @IsString() @MaxLength(32) @IsValidPhone()
  phone?: string | null;
  @IsOptional() @IsString() @MaxLength(8 * 1024 * 1024)
  avatarUrl?: string | null;
  @IsOptional() @IsString() @MaxLength(1024)
  currentPassword?: string;
  @IsOptional() @IsString() @Length(8, 72)
  @IsByteLength(0, 72)
  newPassword?: string;
}
