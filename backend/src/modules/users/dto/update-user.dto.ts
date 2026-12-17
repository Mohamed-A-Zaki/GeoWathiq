import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, ValidateIf } from 'class-validator';
import { IsValidFullName, IsValidUsername } from '../../../common/validation';
import { AccountStatus, UserRole } from '../entities/user.entity';

/**
 * Account edit payload (PRD-047). At least one of the four fields must be
 * present; there is no password property, so sending `password` is rejected by
 * whitelist validation and a password reset stays a separate action.
 */
export class UpdateUserDto {
  @ApiPropertyOptional({
    example: 'System Admin',
    description: 'Full name (trimmed, 1-100 characters)',
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsValidFullName()
  name?: string;

  @ApiPropertyOptional({
    example: 'admin.user',
    description:
      'Username (trimmed, 3-50 ASCII letters, digits, dots, underscores, or hyphens)',
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsValidUsername()
  username?: string;

  @ApiPropertyOptional({
    enum: UserRole,
    example: UserRole.Viewer,
    description: 'Account role',
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsEnum(UserRole, { message: 'ROLE_INVALID' })
  role?: UserRole;

  @ApiPropertyOptional({
    enum: AccountStatus,
    example: AccountStatus.Inactive,
    description: 'Account status (active enables sign-in)',
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsEnum(AccountStatus, { message: 'STATUS_INVALID' })
  status?: AccountStatus;
}
