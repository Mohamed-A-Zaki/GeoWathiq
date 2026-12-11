import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';

/**
 * Account data access shared through the `users` module's exported service
 * (ARCH-011). The account management endpoints extend this service in a later
 * task; authentication only needs the lookups and the password update below.
 */
@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly users: Repository<User>,
  ) {}

  findByEmail(email: string): Promise<User | null> {
    return this.users.findOne({
      where: { email: email.trim().toLowerCase() },
    });
  }

  findById(id: string): Promise<User | null> {
    return this.users.findOne({ where: { id } });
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
}
