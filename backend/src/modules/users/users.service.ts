import { Inject, Injectable } from '@nestjs/common';
import { DataSource, type Repository } from 'typeorm';
import type { SystemRole } from '../../common/decorators/roles.decorator';
import { User } from './entities/user.entity';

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

/**
 * Account data-access boundary for the users module (ARCH-011). Other modules
 * consume these methods instead of importing the `User` entity directly.
 */
@Injectable()
export class UsersService {
  constructor(@Inject(DataSource) private readonly dataSource: DataSource) {}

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
}
