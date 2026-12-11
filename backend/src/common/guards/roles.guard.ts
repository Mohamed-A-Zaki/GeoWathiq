import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { ROLES_KEY, type SystemRole } from '../decorators/roles.decorator';

/** The part of the authenticated request the guard reads. */
interface RequestWithUser extends Request {
  user?: { role: string };
}

/**
 * Enforces the roles declared with `@Roles(...)`. It runs after `JwtAuthGuard`,
 * so the user is already loaded; a Viewer hitting an admin route gets 403
 * `NOT_AUTHORIZED` while the session stays valid (PRD-001, PRD-007).
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<SystemRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!required || required.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const user = request.user;

    if (!user) {
      throw new UnauthorizedException({
        code: 'UNAUTHORIZED',
        message: 'Authentication required',
      });
    }

    if (!required.includes(user.role as SystemRole)) {
      throw new ForbiddenException({
        code: 'NOT_AUTHORIZED',
        message: 'Not authorized',
      });
    }

    return true;
  }
}
