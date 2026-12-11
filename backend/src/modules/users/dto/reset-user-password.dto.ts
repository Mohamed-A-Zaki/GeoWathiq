import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class ResetUserPasswordDto {
  @ApiProperty({ example: 'a-new-password' })
  @IsString()
  @IsNotEmpty()
  password: string;
}
