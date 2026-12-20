import type { Request } from 'express';

export const REQUEST_ID_HEADER = 'X-Request-Id';

export interface RequestActor {
  id?: string;
  role?: string;
  name?: string;
  username?: string;
  status?: string;
}

/** Express request enriched by the foundation middleware and auth guard. */
export interface RequestWithContext extends Request {
  requestId?: string;
  requestStartedAt?: number;
  user?: RequestActor;
}
