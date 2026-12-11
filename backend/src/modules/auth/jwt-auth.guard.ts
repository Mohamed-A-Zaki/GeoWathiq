import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { IS_PUBLIC_KEY } from '../../common/decorators/public.decorator';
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
 * Global session guard (ARCH-029). It skips routes marked `@Public()`,
 * validates the session cookie, reloads the account on every request so a
 * deleted user's still-signed JWT is rejected immediately (TDR-014), and
 * attaches the loaded user to the request for the remaining guards and route
 * handlers.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly users: UsersService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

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
