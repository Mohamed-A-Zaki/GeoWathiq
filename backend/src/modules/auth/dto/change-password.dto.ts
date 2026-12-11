import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

/**
 * The current password is not required from the client: the authenticated
 * session identifies the account (PRD-035). Emptiness is checked in the
 * service so the response can name the failing rule.
 */
export class ChangePasswordDto {
  @ApiProperty({
    description:
      'New password; must be non-empty and differ from the current one.',
  })
  @IsString()
  newPassword: string;

  @ApiProperty({ description: 'Must match `newPassword`.' })
  @IsString()
  confirmPassword: string;
}
