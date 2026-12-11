import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: string[];
  };
}

const STATUS_CODES: Partial<Record<number, string>> = {
  [HttpStatus.BAD_REQUEST]: 'BAD_REQUEST',
  [HttpStatus.UNAUTHORIZED]: 'UNAUTHORIZED',
  [HttpStatus.FORBIDDEN]: 'FORBIDDEN',
  [HttpStatus.NOT_FOUND]: 'NOT_FOUND',
  [HttpStatus.CONFLICT]: 'CONFLICT',
  [HttpStatus.PAYLOAD_TOO_LARGE]: 'PAYLOAD_TOO_LARGE',
  [HttpStatus.UNPROCESSABLE_ENTITY]: 'UNPROCESSABLE_ENTITY',
  [HttpStatus.INTERNAL_SERVER_ERROR]: 'INTERNAL_SERVER_ERROR',
};

/**
 * Global exception filter that renders every failure as the approved envelope:
 * `{ error: { code, message, details? } }`.
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    if (status >= 500) {
      this.logger.error(
        `${request.method} ${request.originalUrl} -> ${status}`,
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    const body: ApiErrorBody = {
      error: this.toEnvelope(exception, status),
    };

    response.status(status).json(body);
  }

  private toEnvelope(
    exception: unknown,
    status: number,
  ): ApiErrorBody['error'] {
    const fallbackCode = STATUS_CODES[status] ?? `HTTP_${status}`;

    if (!(exception instanceof HttpException)) {
      return {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Internal server error',
      };
    }

    const exceptionResponse = exception.getResponse();

    if (typeof exceptionResponse === 'string') {
      return { code: fallbackCode, message: exceptionResponse };
    }

    const body = exceptionResponse as {
      code?: unknown;
      message?: unknown;
      error?: unknown;
    };
    const code = typeof body.code === 'string' ? body.code : fallbackCode;

    if (Array.isArray(body.message)) {
      return {
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        details: body.message.map(String),
      };
    }

    if (typeof body.message === 'string') {
      return { code, message: body.message };
    }

    if (typeof body.error === 'string') {
      return { code, message: body.error };
    }

    return { code, message: exception.message };
  }
}
