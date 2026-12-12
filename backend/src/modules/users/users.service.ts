import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import argon2 from 'argon2';
import { DataSource, Repository } from 'typeorm';
import { CreateUserDto } from './dto/create-user.dto';
import {
  ListUsersQueryDto,
  type UserSortField,
} from './dto/list-users-query.dto';
import { ResetUserPasswordDto } from './dto/reset-user-password.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { User, UserRole } from './entities/user.entity';

/** The credential-free account shape every users response uses. */
export interface UserResponse {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

/** One page of accounts with its total (PRD-036). */
export interface UserListResponse {
  items: UserResponse[];
  total: number;
  page: number;
  pageSize: number;
}

/** Maps an allowed sort field to its safe user column (PRD-036). */
const SORT_COLUMNS: Record<UserSortField, 'name' | 'createdAt'> = {
  name: 'name',
  createdAt: 'createdAt',
};

/** The PostgreSQL driver error fields the service maps to API errors. */
interface PgError {
  code?: string;
  constraint?: string;
}

const EMAIL_UNIQUE_INDEX = 'uix_users_email';
const CREATOR_FOREIGN_KEY = 'fk_assets_created_by';

function userNotFound(): NotFoundException {
  return new NotFoundException({
    code: 'USER_NOT_FOUND',
    message: 'User not found',
  });
}

function duplicateEmail(): ConflictException {
  return new ConflictException({
    code: 'DUPLICATE_EMAIL',
    message: 'A user with this email already exists',
  });
}

function lastAdmin(): ConflictException {
  return new ConflictException({
    code: 'LAST_ADMIN',
    message: 'At least one active System Admin is required',
  });
}

function userCreatedAssets(): ConflictException {
  return new ConflictException({
    code: 'USER_CREATED_ASSETS',
    message: 'A user who created assets cannot be deleted',
  });
}

function driverError(error: unknown): PgError | null {
  if (typeof error !== 'object' || error === null) {
    return null;
  }

  const candidate = error as { driverError?: unknown } & PgError;
  const driver = candidate.driverError;

  // TypeORM wraps driver failures in `QueryFailedError`, but duck typing also
  // covers a raw pg error surfaced by a transaction or a different module copy.
  if (typeof driver === 'object' && driver !== null) {
    return driver;
  }

  return candidate;
}

function isViolation(
  error: unknown,
  codes: string | string[],
  constraint: string,
): boolean {
  const driver = driverError(error);

  if (!driver?.code || driver.constraint !== constraint) {
    return false;
  }

  return Array.isArray(codes)
    ? codes.includes(driver.code)
    : driver.code === codes;
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function toUserResponse(user: User): UserResponse {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, { type: argon2.argon2id });
}

/**
 * Account data access and admin account management (ARCH-011, ARCH-036).
 * Authentication consumes the lookups and `updatePassword`; the controller
 * exposes the admin-only CRUD, reset, and guard rules from PRD-009/PRD-032.
 */
@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly users: Repository<User>,
    private readonly dataSource: DataSource,
  ) {}

  findByEmail(email: string): Promise<User | null> {
    return this.users.findOne({
      where: { email: normalizeEmail(email) },
    });
  }

  findById(id: string): Promise<User | null> {
    return this.users.findOne({ where: { id } });
  }

  /**
   * Returns one page of accounts without credential or forced-change fields,
   * ordered by the requested safe field (PRD-036).
   */
  async findAll(query: ListUsersQueryDto): Promise<UserListResponse> {
    const { page, pageSize, sort, order } = query;
    const [users, total] = await this.users.findAndCount({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
      order: {
        [SORT_COLUMNS[sort]]: order === 'asc' ? 'ASC' : 'DESC',
      },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });

    return {
      items: users.map(toUserResponse),
      total,
      page,
      pageSize,
    };
  }

  /**
   * Creates an account with an Argon2id hash (TDR-018), a normalized unique
   * email (DB-009), and no forced password change. A duplicate email is a
   * 409 `DUPLICATE_EMAIL` conflict, including the unique-index race case.
   */
  async create(dto: CreateUserDto): Promise<UserResponse> {
    const user = this.users.create({
      name: dto.name,
      email: normalizeEmail(dto.email),
      passwordHash: await hashPassword(dto.password),
      role: dto.role,
      mustChangePassword: false,
    });

    try {
      await this.users.save(user);
    } catch (error) {
      if (isViolation(error, '23505', EMAIL_UNIQUE_INDEX)) {
        throw duplicateEmail();
      }

      throw error;
    }

    return toUserResponse(user);
  }

  /**
   * Updates name, email, or role. Role changes run in a transaction that locks
   * every admin row before counting (DB minimum-admin rule), so concurrent
   * demotions cannot leave the system without a System Admin (PRD-009).
   */
  async update(id: string, dto: UpdateUserDto): Promise<UserResponse> {
    try {
      return await this.dataSource.transaction(async (manager) => {
        const repository = manager.getRepository(User);
        const admins = await this.lockAdmins(repository);
        const user = await repository.findOne({ where: { id } });

        if (!user) {
          throw userNotFound();
        }

        const nextRole = dto.role ?? user.role;

        if (
          user.role === UserRole.SystemAdmin &&
          nextRole === UserRole.Viewer &&
          admins.length <= 1
        ) {
          throw lastAdmin();
        }

        if (dto.name !== undefined) {
          user.name = dto.name;
        }

        if (dto.email !== undefined) {
          user.email = normalizeEmail(dto.email);
        }

        user.role = nextRole;
        await repository.save(user);

        return toUserResponse(user);
      });
    } catch (error) {
      if (isViolation(error, '23505', EMAIL_UNIQUE_INDEX)) {
        throw duplicateEmail();
      }

      throw error;
    }
  }

  /**
   * Stores a new Argon2id hash and leaves `must_change_password` untouched
   * (PRD-011): only the seeded initial admin is forced to change. A targeted
   * update writes only `passwordHash`, so a concurrent delete is not
   * resurrected and a concurrent edit is not reverted (PRD-032).
   */
  async resetPassword(
    id: string,
    dto: ResetUserPasswordDto,
  ): Promise<UserResponse> {
    const result = await this.users.update(
      { id },
      { passwordHash: await hashPassword(dto.password) },
    );

    if (!result.affected) {
      throw userNotFound();
    }

    const user = await this.findById(id);

    if (!user) {
      throw userNotFound();
    }

    return toUserResponse(user);
  }

  /**
   * Hard-deletes an account after locking the admin rows. The last admin is
   * blocked (PRD-009); the `assets.created_by_user_id` FK maps to 409
   * `USER_CREATED_ASSETS` for users who created assets (PRD-032, DB-003).
   */
  async remove(id: string): Promise<void> {
    try {
      await this.dataSource.transaction(async (manager) => {
        const repository = manager.getRepository(User);
        const admins = await this.lockAdmins(repository);
        const user = await repository.findOne({ where: { id } });

        if (!user) {
          throw userNotFound();
        }

        if (user.role === UserRole.SystemAdmin && admins.length <= 1) {
          throw lastAdmin();
        }

        await repository.delete({ id });
      });
    } catch (error) {
      // PostgreSQL raises 23001 for ON DELETE RESTRICT and 23503 for NO ACTION.
      if (isViolation(error, ['23503', '23001'], CREATOR_FOREIGN_KEY)) {
        throw userCreatedAssets();
      }

      throw error;
    }
  }

  /**
   * Stores a new password hash and, when requested, clears the forced-change
   * flag (PRD-035). Returns the updated user, or `null` when the account no
   * longer exists.
   */
  async updatePassword(
    id: string,
    passwordHash: string,
    clearMustChangePassword: boolean,
  ): Promise<User | null> {
    const patch: Partial<User> = { passwordHash };

    if (clearMustChangePassword) {
      patch.mustChangePassword = false;
    }

    await this.users.update({ id }, patch);

    return this.findById(id);
  }

  /**
   * Locks the System Admin rows in a stable order so competing demotions or
   * deletions serialize; the returned rows are the admin count for the guards.
   */
  private lockAdmins(repository: Repository<User>): Promise<User[]> {
    return repository.find({
      where: { role: UserRole.SystemAdmin },
      order: { id: 'ASC' },
      lock: { mode: 'pessimistic_write' },
    });
  }
}
