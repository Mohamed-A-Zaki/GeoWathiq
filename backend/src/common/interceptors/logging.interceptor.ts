import {
  CallHandler,
  ExecutionContext,
  HttpException,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import type { Response } from 'express';
import { Observable, catchError, finalize, throwError } from 'rxjs';
import type { RequestWithContext } from '../middleware/request-context';
import type { LogLevel, StructuredLogger } from './structured-logger';

function errorStatusCode(exception: unknown): number {
  if (exception instanceof HttpException) {
    return exception.getStatus();
  }

  if (exception !== null && typeof exception === 'object') {
    const candidate = exception as { status?: unknown; statusCode?: unknown };
    if (typeof candidate.status === 'number' && candidate.status >= 400) {
      return candidate.status;
    }
    if (
      typeof candidate.statusCode === 'number' &&
      candidate.statusCode >= 400
    ) {
      return candidate.statusCode;
    }
  }

  return 500;
}

function errorCodeFor(exception: unknown, status: number): string {
  if (exception instanceof HttpException) {
    const response = exception.getResponse();
    if (response !== null && typeof response === 'object') {
      const body = response as { code?: unknown };
      if (typeof body.code === 'string' && body.code.length > 0) {
        return body.code;
      }
    }
  }

  // Keep in sync with the fallback codes in the error filter.
  const fallback: Record<number, string> = {
    400: 'BAD_REQUEST',
    401: 'UNAUTHORIZED',
    403: 'FORBIDDEN',
    404: 'NOT_FOUND',
    405: 'METHOD_NOT_ALLOWED',
    409: 'CONFLICT',
    413: 'PAYLOAD_TOO_LARGE',
    415: 'UNSUPPORTED_MEDIA_TYPE',
    422: 'UNPROCESSABLE_ENTITY',
    429: 'TOO_MANY_REQUESTS',
    500: 'INTERNAL_SERVER_ERROR',
  };

  return fallback[status] ?? `HTTP_${status}`;
}

function routeTemplate(request: RequestWithContext): string {
  const requestWithRoute = request as unknown as {
    route?: { path?: unknown };
  };
  const routePath = requestWithRoute.route?.path;
  return typeof routePath === 'string' ? routePath : request.path;
}

function actorField(
  request: RequestWithContext,
  key: 'id' | 'role',
): string | undefined {
  const value = request.user?.[key];
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

/**
 * Structured JSON request logger: one line per completed request with UTC
 * timestamp, level, request id, method, route template, status code, duration,
 * actor id/role when present, and error code for failures. Request bodies,
 * cookies, and headers are never read or logged.
 */
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  constructor(private readonly logger: StructuredLogger) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const request = http.getRequest<RequestWithContext>();
    const response = http.getResponse<Response>();
    const startedAt = request.requestStartedAt ?? Date.now();
    let failureStatus: number | null = null;
    let failureCode: string | null = null;

    return next.handle().pipe(
      catchError((exception: unknown) => {
        failureStatus = errorStatusCode(exception);
        failureCode = errorCodeFor(exception, failureStatus);
        return throwError(() => exception);
      }),
      finalize(() => {
        const statusCode = failureStatus ?? response.statusCode;
        const level: LogLevel =
          statusCode >= 500 ? 'error' : statusCode >= 400 ? 'warn' : 'info';
        const actorId = actorField(request, 'id');
        const actorRole = actorField(request, 'role');

        this.logger.logRequest(level, {
          requestId: request.requestId ?? '',
          method: request.method,
          route: routeTemplate(request),
          statusCode,
          durationMs: Math.max(0, Date.now() - startedAt),
          ...(actorId ? { actorId } : {}),
          ...(actorRole ? { actorRole } : {}),
          errorCode: failureCode,
        });
      }),
    );
  }
}
