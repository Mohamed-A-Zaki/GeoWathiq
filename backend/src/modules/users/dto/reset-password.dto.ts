import { ApiProperty } from '@nestjs/swagger';
import { IsValidPassword } from '../../../common/validation';

/** Separate password reset payload (PRD-011, PRD-047, TDR-022). */
export class ResetPasswordDto {
  @ApiProperty({
    example: 'ExamplePass2',
    description: 'New password (8-128 printable characters, never trimmed)',
    writeOnly: true,
  })
  @IsValidPassword()
  newPassword: string;
}
