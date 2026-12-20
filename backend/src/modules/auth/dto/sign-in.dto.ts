import { ApiProperty } from '@nestjs/swagger';
import { IsValidPassword, IsValidUsername } from '../../../common/validation';

/** Username/password sign-in payload (PRD-006, TDR-022). */
export class SignInDto {
  @ApiProperty({
    example: 'admin.user',
    description: 'Username (case-insensitive, trimmed for lookup)',
  })
  @IsValidUsername()
  username: string;

  @ApiProperty({
    example: 'ExamplePass1',
    description: 'Case-sensitive password',
  })
  @IsValidPassword()
  password: string;
}
