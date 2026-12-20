import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import {
  IsValidFullName,
  IsValidPassword,
  IsValidUsername,
} from '../../../common/validation';
import { UserRole } from '../entities/user.entity';

/** System Admin account creation payload (PRD-002, PRD-047, TDR-022). */
export class CreateUserDto {
  @ApiProperty({
    example: 'System Admin',
    description: 'Full name (trimmed, 1-100 characters)',
  })
  @IsValidFullName()
  name: string;

  @ApiProperty({
    example: 'admin.user',
    description:
      'Username (trimmed, 3-50 ASCII letters, digits, dots, underscores, or hyphens)',
  })
  @IsValidUsername()
  username: string;

  @ApiProperty({
    example: 'ExamplePass1',
    description: 'Initial password (8-128 printable characters, never trimmed)',
    writeOnly: true,
  })
  @IsValidPassword()
  password: string;

  @ApiProperty({
    enum: UserRole,
    example: UserRole.Viewer,
    description: 'Account role',
  })
  @IsEnum(UserRole, { message: 'ROLE_INVALID' })
  role: UserRole;
}
