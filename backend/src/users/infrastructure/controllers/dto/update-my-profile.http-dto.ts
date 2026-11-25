import { IsByteLength, IsOptional, IsString, Length, MaxLength } from 'class-validator';
import { UserValidationRules } from '../../../domain/rules/user-validation.rules';
export class UpdateMyProfileHttpDto {
  @IsOptional() @IsString() @Length(UserValidationRules.MIN_NAME_LENGTH, UserValidationRules.MAX_NAME_LENGTH)
  fullName?: string;
  @IsOptional() @IsString() @MaxLength(32)
  phone?: string | null;
  @IsOptional() @IsString() @MaxLength(8 * 1024 * 1024)
  avatarUrl?: string | null;
  @IsOptional() @IsString() @MaxLength(1024)
  currentPassword?: string;
  @IsOptional() @IsString() @Length(8, 72)
  @IsByteLength(0, 72)
  newPassword?: string;
}
