import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import type { Response } from 'express';
import type { AppConfig } from '../../config/configuration';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { StructuredLogger } from '../interceptors/structured-logger';
import type { RequestWithContext } from '../middleware/request-context';
import {
  SESSION_AUTHENTICATOR,
  SESSION_COOKIE_NAME,
  type SessionAuthenticator,
} from './session-authenticator';

function readSessionToken(request: RequestWithContext): string | undefined {
  const requestWithCookies = request as unknown as {
    cookies?: Record<string, unknown>;
  };
  const parsed = requestWithCookies.cookies?.[SESSION_COOKIE_NAME];
  if (typeof parsed === 'string' && parsed.length > 0) {
    return parsed;
  }

  const headers = request.headers as Record<string, unknown> | undefined;
  const rawHeader = headers?.cookie;
  const header = typeof rawHeader === 'string' ? rawHeader : undefined;
  if (!header) {
    return undefined;
  }

  for (const segment of header.split(';')) {
    const separator = segment.indexOf('=');
    if (separator < 0) {
      continue;
    }
    const name = segment.slice(0, separator).trim();
    if (name !== SESSION_COOKIE_NAME) {
      continue;
    }
    const value = segment.slice(separator + 1).trim();
    return value.length > 0 ? value : undefined;
  }

  return undefined;
}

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
 * Global session guard (ARCH-029, TDR-014, ARCH-041). Routes marked
 * `@Public()` pass through untouched. Every other route must carry a valid
 * signed session cookie whose account still exists and is `active`; the
 * current database role/status are attached to `request.user`. Rejected
 * requests emit a security event because guards run before the request
 * logging interceptor.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  private readonly logger: StructuredLogger;

  constructor(
    private readonly reflector: Reflector,
    configService: ConfigService,
    @Inject(SESSION_AUTHENTICATOR)
    private readonly authenticator: SessionAuthenticator,
  ) {
    const config = configService.getOrThrow<AppConfig>('app');
    this.logger = new StructuredLogger({
      logDir: config.logDir,
      logLevel: config.logLevel,
      logRetentionDays: config.logRetentionDays,
    });
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const http = context.switchToHttp();
    const request = http.getRequest<RequestWithContext>();
    const response = http.getResponse<Response>();
    const token = readSessionToken(request);

    if (!token) {
      this.reject(request, 'missing_session');
    }

    const result = await this.authenticator.authenticate(token);

    if (!result.authenticated) {
      this.reject(request, result.reason);
    }

    request.user = {
      id: result.user.id,
      name: result.user.name,
      username: result.user.username,
      role: result.user.role,
      status: result.user.status,
    };

    if (result.setCookieHeader) {
      response.setHeader('Set-Cookie', result.setCookieHeader);
      this.logger.securityEvent('session_refreshed', {
        requestId: request.requestId ?? '',
        method: request.method,
        route: routeTemplate(request),
        actorId: result.user.id,
        actorRole: result.user.role,
        clientIp: clientIp(request),
      });
    }

    return true;
  }

  private reject(request: RequestWithContext, reason: string): never {
    const startedAt = request.requestStartedAt ?? Date.now();
    this.logger.securityEvent(
      'session_rejected',
      {
        requestId: request.requestId ?? '',
        method: request.method,
        route: routeTemplate(request),
        statusCode: 401,
        durationMs: Math.max(0, Date.now() - startedAt),
        errorCode: 'UNAUTHORIZED',
        reason,
        clientIp: clientIp(request),
      },
      'warn',
    );

    throw new UnauthorizedException({
      code: 'UNAUTHORIZED',
      message: 'Authentication required',
    });
  }
}
