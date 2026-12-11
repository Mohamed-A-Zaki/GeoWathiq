import { ApiProperty } from '@nestjs/swagger';
import { Transform, type TransformFnParams } from 'class-transformer';
import { IsEmail, IsEnum, IsNotEmpty, IsString } from 'class-validator';
import { UserRole } from '../entities/user.entity';

/** Trims and lowercases the account email before validation and storage. */
function normalizeEmail({ value }: TransformFnParams): unknown {
  return typeof value === 'string' ? value.trim().toLowerCase() : value;
}

export class CreateUserDto {
  @ApiProperty({ example: 'Field Inspector' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'inspector@example.com' })
  @Transform(normalizeEmail)
  @IsEmail()
  email: string;

  @ApiProperty({ enum: UserRole, example: UserRole.Viewer })
  @IsEnum(UserRole)
  role: UserRole;

  @ApiProperty({ example: 'initial-password' })
  @IsString()
  @IsNotEmpty()
  password: string;
}
