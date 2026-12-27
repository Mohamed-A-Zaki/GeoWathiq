import { applyManagementFilters } from '../../common/search/management-list-query';
import {
  BadRequestException,
  ConflictException,
  HttpException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DataSource, type EntityManager, type Repository } from 'typeorm';
import type { SystemRole } from '../../common/decorators/roles.decorator';
import { StructuredLogger } from '../../common/interceptors/structured-logger';
import type { AppConfig } from '../../config/configuration';
import { PasswordHasher } from '../auth/password-hasher.service';
import type { CreateUserDto } from './dto/create-user.dto';
import type { ListUsersQueryDto } from './dto/list-users-query.dto';
import type { ResetPasswordDto } from './dto/reset-password.dto';
import type { UpdateUserDto } from './dto/update-user.dto';
import { AccountStatus, User, UserRole } from './entities/user.entity';

/** Account status values exposed through the Users service boundary (DB-005). */
export type AccountStatusValue = 'active' | 'inactive';

/**
 * Account data returned by `UsersService`. `passwordHash` is only present for
 * authentication checks and is never serialized into an API response.
 */
export interface AccountRecord {
  id: string;
  name: string;
  username: string;
  passwordHash: string;
  role: SystemRole;
  status: AccountStatusValue;
}

/** Credential-free account shape returned by every users endpoint. */
export interface AccountResponse {
  id: string;
  name: string;
  username: string;
  role: SystemRole;
  status: AccountStatusValue;
  createdAt: string;
  updatedAt: string;
}

export interface UserListMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface UserListResult {
  items: AccountResponse[];
  meta: UserListMeta;
}

export interface AccountMutationContext {
  actorId: string;
  actorRole?: string;
  requestId: string;
  route: string;
  clientIp: string;
  method: string;
}

const PAGE_SIZE = 10;
const MAX_TRANSACTION_ATTEMPTS = 5;
const POSTGRES_UNIQUE_VIOLATION = '23505';
const POSTGRES_SERIALIZATION_FAILURE = '40001';
const USERNAME_UNIQUE_INDEX = 'uix_users_username_lower';

function toAccountRecord(user: User): AccountRecord {
  return {
    id: user.id,
    name: user.name,
    username: user.username,
    passwordHash: user.passwordHash,
    role: user.role,
    status: user.status,
  };
}

function toAccountResponse(user: User): AccountResponse {
  return {
    id: user.id,
    name: user.name,
    username: user.username,
    role: user.role,
    status: user.status,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

interface PostgresErrorShape {
  code?: string;
  constraint?: string;
}

/** Reads PostgreSQL error details from a TypeORM driver error without leaks. */
function postgresErrorShape(error: unknown): PostgresErrorShape {
  if (error === null || typeof error !== 'object') {
    return {};
  }

  const candidate = error as {
    code?: unknown;
    constraint?: unknown;
    driverError?: unknown;
  };
  let driver: { code?: unknown; constraint?: unknown } | undefined;
  if (
    candidate.driverError !== null &&
    typeof candidate.driverError === 'object'
  ) {
    driver = candidate.driverError;
  }

  const code =
    typeof driver?.code === 'string'
      ? driver.code
      : typeof candidate.code === 'string'
        ? candidate.code
        : undefined;
  const constraint =
    typeof driver?.constraint === 'string'
      ? driver.constraint
      : typeof candidate.constraint === 'string'
        ? candidate.constraint
        : undefined;

  return { code, constraint };
}

function isUsernameTakenError(error: unknown): boolean {
  const { code, constraint } = postgresErrorShape(error);
  return (
    code === POSTGRES_UNIQUE_VIOLATION && constraint === USERNAME_UNIQUE_INDEX
  );
}

function isSerializationFailure(error: unknown): boolean {
  return postgresErrorShape(error).code === POSTGRES_SERIALIZATION_FAILURE;
}

function userNotFound(): NotFoundException {
  return new NotFoundException({
    code: 'USER_NOT_FOUND',
    message: 'Account not found',
  });
}

function usernameTaken(): ConflictException {
  return new ConflictException({
    code: 'USERNAME_TAKEN',
    message: 'Username is already in use',
  });
}

function selfActionNotAllowed(): ConflictException {
  return new ConflictException({
    code: 'SELF_ACTION_NOT_ALLOWED',
    message: 'You cannot change your own role or deactivate your own account',
  });
}

function lastActiveAdmin(): ConflictException {
  return new ConflictException({
    code: 'LAST_ACTIVE_ADMIN',
    message: 'At least one active System Admin must remain',
  });
}

function emptyUpdate(): BadRequestException {
  return new BadRequestException({
    code: 'VALIDATION_FAILED',
    message: 'Validation failed',
    details: [
      {
        field: 'body',
        code: 'AT_LEAST_ONE_FIELD_REQUIRED',
        message: 'At least one of name, username, role, or status is required',
      },
    ],
  });
}

function serializationRetryDelay(attempt: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 10 * attempt);
  });
}

/**
 * Account data-access boundary for the users module (ARCH-011). Other modules
 * consume these methods instead of importing the `User` entity directly.
 */
@Injectable()
export class UsersService {
  private readonly logger: StructuredLogger;

  constructor(
    @Inject(DataSource) private readonly dataSource: DataSource,
    private readonly passwordHasher: PasswordHasher,
    configService: ConfigService,
  ) {
    const config = configService.getOrThrow<AppConfig>('app');
    this.logger = new StructuredLogger({
      logDir: config.logDir,
      logLevel: config.logLevel,
      logRetentionDays: config.logRetentionDays,
    });
  }

  private repository(): Repository<User> {
    return this.dataSource.getRepository(User);
  }

  async findById(id: string): Promise<AccountRecord | null> {
    const user = await this.repository().findOne({ where: { id } });
    return user ? toAccountRecord(user) : null;
  }

  async findByUsernameLower(
    usernameLower: string,
  ): Promise<AccountRecord | null> {
    const user = await this.repository()
      .createQueryBuilder('user')
      .where('lower(user.username) = :usernameLower', { usernameLower })
      .getOne();
    return user ? toAccountRecord(user) : null;
  }

  async listAccounts(query: ListUsersQueryDto): Promise<UserListResult> {
    const requestedPage = query.page ?? 1;
    const sort = query.sort ?? 'created_at';
    const order = query.order ?? 'desc';
    const repository = this.repository();
    const list = repository.createQueryBuilder('user');
    applyManagementFilters(list, query, ['name', 'username']);
    if (query.role) list.andWhere('user.role = :role', { role: query.role });
    if (query.status)
      list.andWhere('user.status = :status', { status: query.status });
    const total = await list.getCount();
    const totalPages = total === 0 ? 0 : Math.ceil(total / PAGE_SIZE);

    if (total === 0) {
      return {
        items: [],
        meta: { page: 1, pageSize: PAGE_SIZE, total: 0, totalPages: 0 },
      };
    }

    const page = Math.min(requestedPage, totalPages);
    const direction: 'ASC' | 'DESC' = order === 'asc' ? 'ASC' : 'DESC';
    const sortColumn = sort === 'name' ? 'user.name' : 'user.createdAt';
    const users = await list
      .orderBy(sortColumn, direction)
      .addOrderBy('user.id', direction)
      .skip((page - 1) * PAGE_SIZE)
      .take(PAGE_SIZE)
      .getMany();

    return {
      items: users.map(toAccountResponse),
      meta: { page, pageSize: PAGE_SIZE, total, totalPages },
    };
  }

  async createAccount(
    dto: CreateUserDto,
    context: AccountMutationContext,
  ): Promise<AccountResponse> {
    const passwordHash = await this.passwordHasher.hash(dto.password);
    const repository = this.repository();
    const user = repository.create({
      name: dto.name.trim(),
      username: dto.username.trim(),
      passwordHash,
      role: dto.role,
      status: AccountStatus.Active,
    });

    try {
      const saved = await repository.save(user);
      this.logger.securityEvent('account_created', {
        requestId: context.requestId,
        method: context.method,
        route: context.route,
        statusCode: 201,
        actorId: context.actorId,
        actorRole: context.actorRole ?? 'system_admin',
        targetUserId: saved.id,
        action: 'create_account',
        clientIp: context.clientIp,
      });
      return toAccountResponse(saved);
    } catch (error) {
      if (isUsernameTakenError(error)) {
        throw usernameTaken();
      }
      this.logWriteFailure('account_create_failed', context, error);
      throw error;
    }
  }

  async getAccount(id: string): Promise<AccountResponse> {
    const user = await this.repository().findOne({ where: { id } });
    if (!user) {
      throw userNotFound();
    }
    return toAccountResponse(user);
  }

  async updateAccount(
    id: string,
    dto: UpdateUserDto,
    context: AccountMutationContext,
  ): Promise<AccountResponse> {
    if (
      dto.name === undefined &&
      dto.username === undefined &&
      dto.role === undefined &&
      dto.status === undefined
    ) {
      throw emptyUpdate();
    }

    try {
      const updated = await this.runSerializableTransaction(async (manager) => {
        const repository = manager.getRepository(User);
        const target = await repository.findOne({ where: { id } });
        if (!target) {
          throw userNotFound();
        }

        const activeAdminCount = await manager.count(User, {
          where: {
            role: UserRole.SystemAdmin,
            status: AccountStatus.Active,
          },
        });
        const nextRole = dto.role ?? target.role;
        const nextStatus = dto.status ?? target.status;
        const wasActiveAdmin =
          target.role === UserRole.SystemAdmin &&
          target.status === AccountStatus.Active;
        const willBeActiveAdmin =
          nextRole === UserRole.SystemAdmin &&
          nextStatus === AccountStatus.Active;
        const remainingActiveAdmins =
          activeAdminCount -
          (wasActiveAdmin ? 1 : 0) +
          (willBeActiveAdmin ? 1 : 0);

        if (remainingActiveAdmins < 1) {
          throw lastActiveAdmin();
        }

        if (target.id === context.actorId) {
          const changesOwnRole =
            dto.role !== undefined && dto.role !== target.role;
          const disablesOwnAccount =
            dto.status === AccountStatus.Inactive &&
            target.status !== AccountStatus.Inactive;
          if (changesOwnRole || disablesOwnAccount) {
            throw selfActionNotAllowed();
          }
        }

        const fields: Partial<User> = {};
        if (dto.name !== undefined) {
          fields.name = dto.name.trim();
        }
        if (dto.username !== undefined) {
          fields.username = dto.username.trim();
        }
        if (dto.role !== undefined) {
          fields.role = dto.role;
        }
        if (dto.status !== undefined) {
          fields.status = dto.status;
        }
        fields.updatedAt = new Date();

        await manager.update(User, { id }, fields);
        const saved = await repository.findOne({ where: { id } });
        if (!saved) {
          throw userNotFound();
        }
        return saved;
      });

      const changedFields = (
        ['name', 'username', 'role', 'status'] as const
      ).filter((field) => dto[field] !== undefined);

      this.logger.securityEvent('account_updated', {
        requestId: context.requestId,
        method: context.method,
        route: context.route,
        statusCode: 200,
        actorId: context.actorId,
        actorRole: context.actorRole ?? 'system_admin',
        targetUserId: updated.id,
        action: 'update_account',
        changedFields,
        clientIp: context.clientIp,
      });

      return toAccountResponse(updated);
    } catch (error) {
      if (isUsernameTakenError(error)) {
        throw usernameTaken();
      }
      if (!(error instanceof HttpException)) {
        this.logWriteFailure('account_update_failed', context, error, id);
      }
      throw error;
    }
  }

  async resetAccountPassword(
    id: string,
    dto: ResetPasswordDto,
    context: AccountMutationContext,
  ): Promise<void> {
    const repository = this.repository();
    const existing = await repository.findOne({ where: { id } });
    if (!existing) {
      throw userNotFound();
    }

    const passwordHash = await this.passwordHasher.hash(dto.newPassword);

    try {
      const result = await repository.update(
        { id },
        { passwordHash, updatedAt: new Date() },
      );
      if (!result.affected) {
        throw userNotFound();
      }
    } catch (error) {
      if (!(error instanceof HttpException)) {
        this.logWriteFailure(
          'account_password_reset_failed',
          context,
          error,
          id,
        );
      }
      throw error;
    }

    this.logger.securityEvent('account_password_reset', {
      requestId: context.requestId,
      method: context.method,
      route: context.route,
      statusCode: 204,
      actorId: context.actorId,
      actorRole: context.actorRole ?? 'system_admin',
      targetUserId: id,
      action: 'reset_password',
      clientIp: context.clientIp,
    });
  }

  private async runSerializableTransaction<T>(
    work: (manager: EntityManager) => Promise<T>,
  ): Promise<T> {
    for (let attempt = 1; ; attempt += 1) {
      try {
        return await this.dataSource.transaction('SERIALIZABLE', work);
      } catch (error) {
        if (
          isSerializationFailure(error) &&
          attempt < MAX_TRANSACTION_ATTEMPTS
        ) {
          await serializationRetryDelay(attempt);
          continue;
        }
        throw error;
      }
    }
  }

  private logWriteFailure(
    event: string,
    context: AccountMutationContext,
    error: unknown,
    targetUserId?: string,
  ): void {
    const { code, constraint } = postgresErrorShape(error);
    this.logger.log('error', event, {
      requestId: context.requestId,
      method: context.method,
      route: context.route,
      actorId: context.actorId,
      ...(targetUserId ? { targetUserId } : {}),
      ...(code ? { databaseErrorCode: code } : {}),
      ...(constraint ? { constraint } : {}),
    });
  }
}
