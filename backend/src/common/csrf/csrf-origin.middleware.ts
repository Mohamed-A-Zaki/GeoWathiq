import type { Request, RequestHandler } from 'express';
import { errorBody } from '../errors/api-error';
import {
  REQUEST_ID_HEADER,
  type RequestWithContext,
} from '../middleware/request-context';
import type { StructuredLogger } from '../interceptors/structured-logger';

export const MUTATING_METHODS = new Set(['POST', 'PATCH', 'PUT', 'DELETE']);

function normalizeOrigin(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return null;
    }
    return url.origin;
  } catch {
    return null;
  }
}

/** Reads the caller origin from `Origin`, falling back to a `Referer` URL. */
export function readRequestOrigin(request: Request): string | null {
  const origin = request.header('origin');

  if (origin) {
    return origin === 'null' ? null : normalizeOrigin(origin);
  }

  const referer = request.header('referer');
  if (!referer) {
    return null;
  }

  return normalizeOrigin(referer);
}

export interface CsrfOriginMiddlewareOptions {
  allowedOrigins: string[];
  logger: StructuredLogger;
}

/**
 * Origin/Referer CSRF defense for cookie-authenticated mutations (ARCH-037).
 * Missing, `null`, or unlisted origins return 403 `CSRF_ORIGIN_REJECTED`.
 */
export function createCsrfOriginMiddleware(
  options: CsrfOriginMiddlewareOptions,
): RequestHandler {
  const allowed = new Set(
    options.allowedOrigins
      .map((origin) => normalizeOrigin(origin))
      .filter((origin): origin is string => origin !== null),
  );

  return (request, response, next) => {
    if (!MUTATING_METHODS.has(request.method.toUpperCase())) {
      next();
      return;
    }

    const origin = readRequestOrigin(request);
    if (origin !== null && allowed.has(origin)) {
      next();
      return;
    }

    const contextRequest = request as RequestWithContext;
    const requestId = contextRequest.requestId ?? '';
    const startedAt = contextRequest.requestStartedAt ?? Date.now();
    const durationMs = Date.now() - startedAt;

    options.logger.securityEvent(
      'csrf_origin_rejected',
      {
        requestId,
        method: request.method,
        route: request.path,
        statusCode: 403,
        durationMs,
        errorCode: 'CSRF_ORIGIN_REJECTED',
      },
      'warn',
    );

    if (!response.headersSent) {
      response.setHeader(REQUEST_ID_HEADER, requestId);
    }
    response
      .status(403)
      .json(
        errorBody('CSRF_ORIGIN_REJECTED', 'The request origin is not allowed'),
      );
  };
}
