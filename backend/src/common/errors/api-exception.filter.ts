import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import type { Response } from 'express';
import type { ApiErrorBody, ApiErrorDetail } from './api-error';

const STATUS_CODES: Record<number, string> = {
  [HttpStatus.BAD_REQUEST]: 'BAD_REQUEST',
  [HttpStatus.UNAUTHORIZED]: 'UNAUTHORIZED',
  [HttpStatus.FORBIDDEN]: 'FORBIDDEN',
  [HttpStatus.NOT_FOUND]: 'NOT_FOUND',
  [HttpStatus.METHOD_NOT_ALLOWED]: 'METHOD_NOT_ALLOWED',
  [HttpStatus.CONFLICT]: 'CONFLICT',
  [HttpStatus.PAYLOAD_TOO_LARGE]: 'PAYLOAD_TOO_LARGE',
  [HttpStatus.UNSUPPORTED_MEDIA_TYPE]: 'UNSUPPORTED_MEDIA_TYPE',
  [HttpStatus.UNPROCESSABLE_ENTITY]: 'UNPROCESSABLE_ENTITY',
  [HttpStatus.TOO_MANY_REQUESTS]: 'TOO_MANY_REQUESTS',
  [HttpStatus.INTERNAL_SERVER_ERROR]: 'INTERNAL_SERVER_ERROR',
};

const STATUS_MESSAGES: Record<number, string> = {
  [HttpStatus.BAD_REQUEST]: 'Bad request',
  [HttpStatus.UNAUTHORIZED]: 'Authentication required',
  [HttpStatus.FORBIDDEN]: 'Forbidden',
  [HttpStatus.NOT_FOUND]: 'Not found',
  [HttpStatus.METHOD_NOT_ALLOWED]: 'Method not allowed',
  [HttpStatus.CONFLICT]: 'Conflict',
  [HttpStatus.PAYLOAD_TOO_LARGE]: 'Payload too large',
  [HttpStatus.UNSUPPORTED_MEDIA_TYPE]: 'Unsupported media type',
  [HttpStatus.UNPROCESSABLE_ENTITY]: 'Unprocessable entity',
  [HttpStatus.TOO_MANY_REQUESTS]: 'Too many requests',
  [HttpStatus.INTERNAL_SERVER_ERROR]: 'Internal server error',
};

interface ExceptionEnvelope {
  status: number;
  error: ApiErrorBody['error'];
}

function fallbackCode(status: number): string {
  return STATUS_CODES[status] ?? `HTTP_${status}`;
}

function fallbackMessage(status: number): string {
  return STATUS_MESSAGES[status] ?? 'Request failed';
}

function sanitizeDetail(entry: unknown): ApiErrorDetail | null {
  if (entry === null || typeof entry !== 'object') {
    return null;
  }

  const detail = entry as {
    field?: unknown;
    code?: unknown;
    message?: unknown;
  };
  if (
    typeof detail.field !== 'string' ||
    typeof detail.code !== 'string' ||
    typeof detail.message !== 'string'
  ) {
    return null;
  }

  return {
    field: detail.field,
    code: detail.code,
    message: detail.message,
  };
}

function mapDetails(raw: unknown): ApiErrorDetail[] | undefined {
  if (!Array.isArray(raw)) {
    return undefined;
  }

  const details = raw
    .map(sanitizeDetail)
    .filter((detail): detail is ApiErrorDetail => detail !== null);

  return details.length > 0 ? details : undefined;
}

function envelopeFromHttpException(
  exception: HttpException,
): ExceptionEnvelope {
  const status = exception.getStatus();
  const response = exception.getResponse();

  if (status >= 500) {
    return {
      status,
      error: {
        code: fallbackCode(status),
        message: fallbackMessage(status),
      },
    };
  }

  if (response !== null && typeof response === 'object') {
    const body = response as {
      code?: unknown;
      message?: unknown;
      details?: unknown;
    };

    if (typeof body.code === 'string' && body.code.length > 0) {
      const details = mapDetails(body.details);
      return {
        status,
        error: {
          code: body.code,
          message:
            typeof body.message === 'string' && body.message.length > 0
              ? body.message
              : fallbackMessage(status),
          ...(details ? { details } : {}),
        },
      };
    }
  }

  return {
    status,
    error: {
      code: fallbackCode(status),
      message: fallbackMessage(status),
    },
  };
}

function statusFromUnknownException(exception: unknown): number | null {
  if (exception === null || typeof exception !== 'object') {
    return null;
  }

  const candidate = exception as { status?: unknown; statusCode?: unknown };
  const rawStatus =
    typeof candidate.status === 'number'
      ? candidate.status
      : typeof candidate.statusCode === 'number'
        ? candidate.statusCode
        : null;

  if (
    rawStatus !== null &&
    rawStatus >= 400 &&
    rawStatus < 500 &&
    Number.isInteger(rawStatus)
  ) {
    return rawStatus;
  }

  return null;
}

/**
 * Converts any thrown value into the single approved envelope. Stack traces,
 * SQL errors, and internal messages never reach 4xx/5xx responses; only
 * explicit `{ code, message, details? }` envelopes from our own code are
 * preserved (and 5xx responses are always replaced with a generic error).
 */
export function toErrorEnvelope(exception: unknown): ExceptionEnvelope {
  if (exception instanceof HttpException) {
    return envelopeFromHttpException(exception);
  }

  const clientStatus = statusFromUnknownException(exception);
  if (clientStatus !== null) {
    return {
      status: clientStatus,
      error: {
        code: fallbackCode(clientStatus),
        message: fallbackMessage(clientStatus),
      },
    };
  }

  return {
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Internal server error',
    },
  };
}

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const response = context.getResponse<Response>();
    if (response.headersSent) {
      return;
    }

    const { status, error } = toErrorEnvelope(exception);
    const body: ApiErrorBody = { error };
    response.status(status).json(body);
  }
}
