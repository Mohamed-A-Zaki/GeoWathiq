import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Roles } from '../../common/decorators/roles.decorator';
import type { RequestWithContext } from '../../common/middleware/request-context';
import {
  AccountResponseDto,
  UserListResponseDto,
} from './dto/account-response.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { ListUsersQueryDto } from './dto/list-users-query.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import {
  UsersService,
  type AccountMutationContext,
  type AccountResponse,
  type UserListResult,
} from './users.service';

function routeTemplate(request: RequestWithContext): string {
  const requestWithRoute = request as unknown as {
    route?: { path?: unknown };
  };
  const routePath = requestWithRoute.route?.path;
  return typeof routePath === 'string' ? routePath : request.path;
}

function clientIp(request: RequestWithContext): string {
  return request.ip || request.socket?.remoteAddress || 'unknown';
}

function mutationContext(request: RequestWithContext): AccountMutationContext {
  return {
    actorId: request.user?.id ?? '',
    actorRole: request.user?.role,
    requestId: request.requestId ?? '',
    route: routeTemplate(request),
    clientIp: clientIp(request),
    method: request.method,
  };
}

const USER_ID_PIPE = new ParseUUIDPipe({
  exceptionFactory: () =>
    new BadRequestException({
      code: 'VALIDATION_FAILED',
      message: 'Validation failed',
      details: [
        {
          field: 'id',
          code: 'ID_INVALID',
          message: 'id must be a valid UUID',
        },
      ],
    }),
});

@ApiTags('users')
@Roles('system_admin')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @ApiOperation({
    summary: 'List accounts with a fixed page size of 10 (System Admin only)',
  })
  @ApiOkResponse({ type: UserListResponseDto })
  @ApiBadRequestResponse({ description: 'Invalid list query parameters.' })
  list(@Query() query: ListUsersQueryDto): Promise<UserListResult> {
    return this.usersService.listAccounts(query);
  }

  @Post()
  @ApiOperation({ summary: 'Create an account with an initial password' })
  @ApiCreatedResponse({ type: AccountResponseDto })
  @ApiBadRequestResponse({ description: 'Invalid account payload.' })
  @ApiConflictResponse({ description: 'Username is already in use.' })
  create(
    @Body() dto: CreateUserDto,
    @Req() request: RequestWithContext,
  ): Promise<AccountResponse> {
    return this.usersService.createAccount(dto, mutationContext(request));
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get one account without credentials' })
  @ApiOkResponse({ type: AccountResponseDto })
  @ApiBadRequestResponse({ description: 'Invalid account id.' })
  @ApiNotFoundResponse({ description: 'Account not found.' })
  getOne(@Param('id', USER_ID_PIPE) id: string): Promise<AccountResponse> {
    return this.usersService.getAccount(id);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Edit name, username, role, or status; never the password',
  })
  @ApiOkResponse({ type: AccountResponseDto })
  @ApiBadRequestResponse({ description: 'Invalid account edit payload.' })
  @ApiNotFoundResponse({ description: 'Account not found.' })
  @ApiConflictResponse({
    description:
      'Username taken, self-protection block, or last-active-admin protection.',
  })
  update(
    @Param('id', USER_ID_PIPE) id: string,
    @Body() dto: UpdateUserDto,
    @Req() request: RequestWithContext,
  ): Promise<AccountResponse> {
    return this.usersService.updateAccount(id, dto, mutationContext(request));
  }

  @Post(':id/reset-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Reset an account password as a separate action' })
  @ApiNoContentResponse({ description: 'Password hash updated.' })
  @ApiBadRequestResponse({ description: 'Invalid reset payload or id.' })
  @ApiNotFoundResponse({ description: 'Account not found.' })
  async resetPassword(
    @Param('id', USER_ID_PIPE) id: string,
    @Body() dto: ResetPasswordDto,
    @Req() request: RequestWithContext,
  ): Promise<void> {
    await this.usersService.resetAccountPassword(
      id,
      dto,
      mutationContext(request),
    );
  }
}
