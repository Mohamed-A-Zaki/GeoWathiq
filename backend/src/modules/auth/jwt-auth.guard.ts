import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { SESSION_COOKIE_NAME } from './auth.constants';
import type { AuthenticatedRequest, SessionTokenPayload } from './auth.types';

function unauthenticated(): UnauthorizedException {
  return new UnauthorizedException({
    code: 'UNAUTHORIZED',
    message: 'Authentication required',
  });
}

/**
 * Validates the session cookie and reloads the account on every request, so a
 * deleted user's still-signed JWT is rejected immediately (TDR-014). The
 * loaded user is attached to the request for the route handlers.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly users: UsersService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const cookies = request.cookies as
      Record<string, string | undefined> | undefined;
    const token = cookies?.[SESSION_COOKIE_NAME];

    if (!token) {
      throw unauthenticated();
    }

    let payload: SessionTokenPayload;

    try {
      payload = await this.jwt.verifyAsync<SessionTokenPayload>(token);
    } catch {
      throw unauthenticated();
    }

    const user = await this.users.findById(payload.sub);

    if (!user) {
      throw unauthenticated();
    }

    request.user = user;

    return true;
  }
}
