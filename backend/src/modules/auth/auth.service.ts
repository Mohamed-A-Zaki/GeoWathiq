import {
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { AppConfig } from '../../config/configuration';
import type { SystemRole } from '../../common/decorators/roles.decorator';
import { StructuredLogger } from '../../common/interceptors/structured-logger';
import type {
  AuthenticatedUser,
  SessionAuthenticationResult,
  SessionAuthenticator,
} from '../../common/guards/session-authenticator';
import { UsersService, type AccountRecord } from '../users/users.service';
import { AuthClock } from './auth-clock';
import type { SignInDto } from './dto/sign-in.dto';
import { PasswordHasher } from './password-hasher.service';
import {
  serializeClearedSessionCookie,
  serializeSessionCookie,
} from './session-cookie';
import { SignInThrottle } from './sign-in-throttle';

export interface PublicUser {
  id: string;
  name: string;
  username: string;
  role: SystemRole;
  status: 'active' | 'inactive';
}

export interface AuthRequestContext {
  clientIp: string;
  requestId: string;
  route: string;
}

export interface SignInResult {
  user: PublicUser;
  setCookieHeader: string;
}

interface SessionTokenClaims {
  sub: string;
  role: string;
  iat: number;
  abs: number;
  exp: number;
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value);
}

function toPublicUser(account: AccountRecord): PublicUser {
  return {
    id: account.id,
    name: account.name,
    username: account.username,
    role: account.role,
    status: account.status,
  };
}

function normalizedUsername(username: string): string {
  return username.trim().toLowerCase();
}

/**
 * Username/password sign-in, stateless expiring JWT session cookies with
 * per-request account reload and sliding refresh, and sign-out (TDR-014,
 * TDR-018, ARCH-029, ARCH-041).
 */
@Injectable()
export class AuthService implements SessionAuthenticator {
  private readonly jwtSecret: string;
  private readonly sessionIdleSeconds: number;
  private readonly sessionAbsoluteSeconds: number;
  private readonly sessionTouchIntervalSeconds: number;
  private readonly cookieSecure: boolean;
  private readonly logger: StructuredLogger;

  constructor(
    configService: ConfigService,
    private readonly jwtService: JwtService,
    private readonly usersService: UsersService,
    private readonly passwordHasher: PasswordHasher,
    private readonly throttle: SignInThrottle,
    private readonly clock: AuthClock,
  ) {
    const config = configService.getOrThrow<AppConfig>('app');
    this.jwtSecret = config.jwtSecret;
    this.sessionIdleSeconds = config.sessionIdleMinutes * 60;
    this.sessionAbsoluteSeconds = config.sessionAbsoluteHours * 60 * 60;
    this.sessionTouchIntervalSeconds = config.sessionTouchIntervalSeconds;
    this.cookieSecure = config.cookieSecure;
    this.logger = new StructuredLogger({
      logDir: config.logDir,
      logLevel: config.logLevel,
      logRetentionDays: config.logRetentionDays,
    });
  }

  async signIn(
    dto: SignInDto,
    context: AuthRequestContext,
  ): Promise<SignInResult> {
    const usernameLower = normalizedUsername(dto.username);
    const now = this.clock.now();
    const nowSec = Math.floor(now.getTime() / 1000);

    if (this.throttle.isBlocked(usernameLower, context.clientIp, now)) {
      this.logger.securityEvent(
        'sign_in_throttled',
        {
          requestId: context.requestId,
          method: 'POST',
          route: context.route,
          statusCode: 429,
          errorCode: 'TOO_MANY_ATTEMPTS',
          username: usernameLower,
          clientIp: context.clientIp,
        },
        'warn',
      );
      throw new HttpException(
        {
          code: 'TOO_MANY_ATTEMPTS',
          message: 'Too many sign-in attempts',
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const account = await this.usersService.findByUsernameLower(usernameLower);
    let passwordValid = false;

    if (account) {
      passwordValid = await this.passwordHasher.verify(
        account.passwordHash,
        dto.password,
      );
    } else {
      await this.passwordHasher.verifyUnknown(dto.password);
    }

    let failureReason:
      'unknown_account' | 'wrong_password' | 'inactive_account' | null = null;
    if (!account) {
      failureReason = 'unknown_account';
    } else if (!passwordValid) {
      failureReason = 'wrong_password';
    } else if (account.status !== 'active') {
      failureReason = 'inactive_account';
    }

    if (!account || failureReason !== null) {
      this.throttle.recordFailure(usernameLower, context.clientIp, now);
      this.logger.securityEvent(
        'sign_in_failed',
        {
          requestId: context.requestId,
          method: 'POST',
          route: context.route,
          statusCode: 401,
          errorCode: 'INVALID_CREDENTIALS',
          username: usernameLower,
          clientIp: context.clientIp,
          reason: failureReason ?? 'unknown_account',
        },
        'warn',
      );
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid username or password',
      });
    }

    this.throttle.clear(usernameLower, context.clientIp);

    const absoluteExpiry = nowSec + this.sessionAbsoluteSeconds;
    const tokenExpiry = Math.min(
      nowSec + this.sessionIdleSeconds,
      absoluteExpiry,
    );
    const token = await this.signToken({
      sub: account.id,
      role: account.role,
      iat: nowSec,
      abs: absoluteExpiry,
      exp: tokenExpiry,
    });
    const setCookieHeader = serializeSessionCookie(
      token,
      tokenExpiry - nowSec,
      this.cookieSecure,
    );

    this.logger.securityEvent('sign_in_succeeded', {
      requestId: context.requestId,
      method: 'POST',
      route: context.route,
      statusCode: 200,
      actorId: account.id,
      actorRole: account.role,
      username: usernameLower,
      clientIp: context.clientIp,
    });

    return { user: toPublicUser(account), setCookieHeader };
  }

  async authenticate(token: string): Promise<SessionAuthenticationResult> {
    const claims = await this.verifyToken(token);
    if (!claims) {
      return { authenticated: false, reason: 'invalid_token' };
    }

    const nowSec = Math.floor(this.clock.now().getTime() / 1000);
    if (claims.exp <= nowSec || claims.abs <= nowSec) {
      return { authenticated: false, reason: 'expired' };
    }

    const account = await this.usersService.findById(claims.sub);
    if (!account) {
      return { authenticated: false, reason: 'account_missing' };
    }

    if (account.status !== 'active') {
      return { authenticated: false, reason: 'inactive_account' };
    }

    let setCookieHeader: string | undefined;
    if (nowSec - claims.iat >= this.sessionTouchIntervalSeconds) {
      const refreshedExpiry = Math.min(
        nowSec + this.sessionIdleSeconds,
        claims.abs,
      );

      if (refreshedExpiry > claims.exp && refreshedExpiry > nowSec) {
        const refreshedToken = await this.signToken({
          sub: account.id,
          role: account.role,
          iat: nowSec,
          abs: claims.abs,
          exp: refreshedExpiry,
        });
        setCookieHeader = serializeSessionCookie(
          refreshedToken,
          refreshedExpiry - nowSec,
          this.cookieSecure,
        );
      }
    }

    const user: AuthenticatedUser = {
      id: account.id,
      name: account.name,
      username: account.username,
      role: account.role,
      status: account.status,
    };

    return setCookieHeader
      ? { authenticated: true, user, setCookieHeader }
      : { authenticated: true, user };
  }

  async signOut(
    token: string | undefined,
    context: AuthRequestContext,
  ): Promise<string> {
    let actorId: string | undefined;
    let actorRole: string | undefined;

    if (token) {
      const result = await this.authenticate(token);
      if (result.authenticated) {
        actorId = result.user.id;
        actorRole = result.user.role;
      }
    }

    this.logger.securityEvent('sign_out', {
      requestId: context.requestId,
      method: 'POST',
      route: context.route,
      statusCode: 204,
      clientIp: context.clientIp,
      ...(actorId ? { actorId, actorRole } : {}),
    });

    return serializeClearedSessionCookie(this.cookieSecure);
  }

  private async signToken(claims: SessionTokenClaims): Promise<string> {
    return this.jwtService.signAsync(claims, {
      secret: this.jwtSecret,
      algorithm: 'HS256',
    });
  }

  private async verifyToken(token: string): Promise<SessionTokenClaims | null> {
    let payload: Record<string, unknown>;
    try {
      // Expiry is checked manually against the injected clock so tests can
      // control time deterministically (TDR-014).
      payload = await this.jwtService.verifyAsync<Record<string, unknown>>(
        token,
        {
          secret: this.jwtSecret,
          algorithms: ['HS256'],
          ignoreExpiration: true,
        },
      );
    } catch {
      return null;
    }

    if (payload === null || typeof payload !== 'object') {
      return null;
    }

    const candidate = payload;
    if (
      typeof candidate.sub !== 'string' ||
      !UUID_PATTERN.test(candidate.sub) ||
      typeof candidate.role !== 'string' ||
      !isInteger(candidate.iat) ||
      !isInteger(candidate.abs) ||
      !isInteger(candidate.exp)
    ) {
      return null;
    }

    if (candidate.exp <= candidate.iat || candidate.abs < candidate.iat) {
      return null;
    }

    const nowSec = Math.floor(this.clock.now().getTime() / 1000);
    if (candidate.iat > nowSec) {
      return null;
    }

    return {
      sub: candidate.sub,
      role: candidate.role,
      iat: candidate.iat,
      abs: candidate.abs,
      exp: candidate.exp,
    };
  }
}
