import { randomUUID } from 'node:crypto';
import type { RequestHandler } from 'express';
import { REQUEST_ID_HEADER, type RequestWithContext } from './request-context';

const CLIENT_REQUEST_ID_PATTERN = /^[A-Za-z0-9._-]{1,128}$/;

/**
 * Assigns a request id to every exchange, records the start time for duration
 * logging, and echoes the id in the `X-Request-Id` response header.
 */
export const requestIdMiddleware: RequestHandler = (
  request,
  response,
  next,
) => {
  const incoming = request.header('x-request-id')?.trim();
  const requestId =
    incoming && CLIENT_REQUEST_ID_PATTERN.test(incoming)
      ? incoming
      : randomUUID();

  const contextRequest = request as RequestWithContext;
  contextRequest.requestId = requestId;
  contextRequest.requestStartedAt = Date.now();
  response.setHeader(REQUEST_ID_HEADER, requestId);
  next();
};
