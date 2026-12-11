import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import argon2 from 'argon2';
import { UsersService } from '../users/users.service';
import type { PublicUser, SessionUser } from './auth.types';
import { ChangePasswordDto } from './dto/change-password.dto';
import { LoginDto } from './dto/login.dto';

function invalidCredentials(): UnauthorizedException {
  return new UnauthorizedException({
    code: 'INVALID_CREDENTIALS',
    message: 'Invalid email or password',
  });
}

function passwordError(code: string, message: string): BadRequestException {
  return new BadRequestException({ code, message });
}

function isBlank(value: string): boolean {
  return value.trim().length === 0;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
  ) {}

  /**
   * Verifies the email/password pair with Argon2id and signs a session JWT
   * with no expiry (TDR-014). Any failure yields the same generic error so the
   * response never reveals whether the email exists (PRD-006).
   */
  async login(dto: LoginDto): Promise<{ token: string; user: PublicUser }> {
    const user = await this.users.findByEmail(dto.email);
    const passwordMatches = user
      ? await this.verifyPassword(user.passwordHash, dto.password)
      : false;

    if (!user || !passwordMatches) {
      throw invalidCredentials();
    }

    const token = await this.jwt.signAsync({
      sub: user.id,
      role: user.role,
    });

    return { token, user: this.toPublicUser(user) };
  }

  /** Maps an account to the credential-free shape every auth response uses. */
  toPublicUser(user: SessionUser): PublicUser {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      mustChangePassword: user.mustChangePassword,
    };
  }

  /**
   * Applies a self-service password change: empty, mismatched, or unchanged
   * values are rejected with a named code; a valid one is stored as an
   * Argon2id hash and clears the forced-change flag (PRD-035, TDR-018).
   */
  async changePassword(
    user: SessionUser,
    dto: ChangePasswordDto,
  ): Promise<PublicUser> {
    if (isBlank(dto.newPassword) || isBlank(dto.confirmPassword)) {
      throw passwordError(
        'PASSWORD_REQUIRED',
        'A new password and its confirmation are required',
      );
    }

    if (dto.newPassword !== dto.confirmPassword) {
      throw passwordError(
        'PASSWORD_MISMATCH',
        'The password confirmation does not match',
      );
    }

    if (await this.verifyPassword(user.passwordHash, dto.newPassword)) {
      throw passwordError(
        'PASSWORD_UNCHANGED',
        'The new password must differ from the current password',
      );
    }

    const passwordHash = await argon2.hash(dto.newPassword, {
      type: argon2.argon2id,
    });
    const updated = await this.users.updatePassword(
      user.id,
      passwordHash,
      true,
    );

    if (!updated) {
      throw invalidCredentials();
    }

    return this.toPublicUser(updated);
  }

  private async verifyPassword(
    hash: string,
    password: string,
  ): Promise<boolean> {
    try {
      return await argon2.verify(hash, password);
    } catch {
      // A malformed stored hash must not authenticate the request.
      return false;
    }
  }
}
