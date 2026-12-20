import { ApiProperty } from '@nestjs/swagger';
import type { SystemRole } from '../../../common/decorators/roles.decorator';
import { AccountStatus, UserRole } from '../entities/user.entity';

/** Account fields returned by every users endpoint; credentials are omitted. */
export class AccountResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '0192f0c4-0000-7000-8000-000000000001',
  })
  id: string;

  @ApiProperty({ example: 'System Admin' })
  name: string;

  @ApiProperty({ example: 'admin.user' })
  username: string;

  @ApiProperty({ enum: UserRole, example: UserRole.SystemAdmin })
  role: SystemRole;

  @ApiProperty({ enum: AccountStatus, example: AccountStatus.Active })
  status: 'active' | 'inactive';

  @ApiProperty({ format: 'date-time', example: '2026-12-17T08:00:00.000Z' })
  createdAt: string;

  @ApiProperty({ format: 'date-time', example: '2026-12-17T08:00:00.000Z' })
  updatedAt: string;
}

export class UserListMetaDto {
  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 10 })
  pageSize: number;

  @ApiProperty({ example: 25 })
  total: number;

  @ApiProperty({ example: 3 })
  totalPages: number;
}

export class UserListResponseDto {
  @ApiProperty({ type: [AccountResponseDto] })
  items: AccountResponseDto[];

  @ApiProperty({ type: UserListMetaDto })
  meta: UserListMetaDto;
}
