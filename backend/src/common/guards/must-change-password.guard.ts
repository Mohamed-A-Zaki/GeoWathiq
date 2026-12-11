import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { ALLOW_DURING_MUST_CHANGE_KEY } from '../decorators/allow-during-must-change.decorator';

/** The part of the authenticated request the guard reads. */
interface RequestWithUser extends Request {
  user?: { mustChangePassword: boolean };
}

/**
 * Confines an account with `must_change_password = true` to the password
 * change, sign-out, and session lookup. Every other endpoint returns 403
 * `PASSWORD_CHANGE_REQUIRED` until the change succeeds (PRD-035).
 */
@Injectable()
export class MustChangePasswordGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const user = request.user;

    if (!user || !user.mustChangePassword) {
      return true;
    }

    const allowed = this.reflector.getAllAndOverride<boolean>(
      ALLOW_DURING_MUST_CHANGE_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (allowed) {
      return true;
    }

    throw new ForbiddenException({
      code: 'PASSWORD_CHANGE_REQUIRED',
      message: 'A password change is required before continuing',
    });
  }
}
