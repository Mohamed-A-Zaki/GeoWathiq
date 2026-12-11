import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { Roles } from '../../common/decorators/roles.decorator';
import { CreateUserDto } from './dto/create-user.dto';
import { ResetUserPasswordDto } from './dto/reset-user-password.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UsersService, type UserResponse } from './users.service';

/**
 * Admin-only account management (PRD-002). Every route requires a System
 * Admin; a Viewer is rejected by the global role guard with 403 and no data.
 */
@ApiTags('users')
@ApiCookieAuth()
@Controller('users')
@Roles('system_admin')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  @ApiOperation({ summary: 'List every account without credential fields' })
  async findAll(): Promise<{ users: UserResponse[] }> {
    return { users: await this.users.findAll() };
  }

  @Post()
  @ApiOperation({ summary: 'Create an account with an initial password' })
  async create(@Body() dto: CreateUserDto): Promise<{ user: UserResponse }> {
    return { user: await this.users.create(dto) };
  }

  @Patch(':id')
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOperation({ summary: 'Update an account name, email, or role' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUserDto,
  ): Promise<{ user: UserResponse }> {
    return { user: await this.users.update(id, dto) };
  }

  @Patch(':id/password')
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOperation({ summary: 'Reset an account password' })
  async resetPassword(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ResetUserPasswordDto,
  ): Promise<{ user: UserResponse }> {
    return { user: await this.users.resetPassword(id, dto) };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOperation({ summary: 'Hard-delete an eligible account' })
  async remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.users.remove(id);
  }
}
