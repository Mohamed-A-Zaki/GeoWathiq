import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import type { AppConfig } from '../../config/configuration';
import { ROLES_KEY, type SystemRole } from '../decorators/roles.decorator';
import { StructuredLogger } from '../interceptors/structured-logger';
import type { RequestWithContext } from '../middleware/request-context';

function routeTemplate(request: RequestWithContext): string {
  const requestWithRoute = request as unknown as {
    route?: { path?: unknown };
  };
  const routePath = requestWithRoute.route?.path;
  return typeof routePath === 'string' ? routePath : request.path;
}

function clientIp(request: RequestWithContext): string {
  return request.ip || request.socket?.remoteAddress || 'unknown';
}

/**
 * Enforces the roles declared with `@Roles(...)`. It runs after `AuthGuard`,
 * so the user is already loaded from the database; a Viewer hitting an admin
 * route gets 403 `NOT_AUTHORIZED` while the session stays valid (PRD-001,
 * PRD-007). Failures emit their own security event because guards run before
 * the request logging interceptor.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  private readonly logger: StructuredLogger;

  constructor(
    private readonly reflector: Reflector,
    configService: ConfigService,
  ) {
    const config = configService.getOrThrow<AppConfig>('app');
    this.logger = new StructuredLogger({
      logDir: config.logDir,
      logLevel: config.logLevel,
      logRetentionDays: config.logRetentionDays,
    });
  }

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<SystemRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!required || required.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<RequestWithContext>();
    const user = request.user;
    const startedAt = request.requestStartedAt ?? Date.now();
    const baseFields = {
      requestId: request.requestId ?? '',
      method: request.method,
      route: routeTemplate(request),
      durationMs: Math.max(0, Date.now() - startedAt),
      clientIp: clientIp(request),
    };

    if (!user) {
      this.logger.securityEvent(
        'authorization_rejected',
        {
          ...baseFields,
          statusCode: 401,
          errorCode: 'UNAUTHORIZED',
          reason: 'missing_session',
        },
        'warn',
      );
      throw new UnauthorizedException({
        code: 'UNAUTHORIZED',
        message: 'Authentication required',
      });
    }

    if (!required.includes(user.role as SystemRole)) {
      this.logger.securityEvent(
        'authorization_forbidden',
        {
          ...baseFields,
          statusCode: 403,
          errorCode: 'NOT_AUTHORIZED',
          actorId: user.id,
          actorRole: user.role,
          requiredRoles: required,
        },
        'warn',
      );
      throw new ForbiddenException({
        code: 'NOT_AUTHORIZED',
        message: 'Not authorized',
      });
    }

    return true;
  }
}
