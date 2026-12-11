import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import type { AppConfig } from '../../config/configuration';

/** Methods that change state and therefore need the origin check. */
const MUTATING_METHODS = new Set(['POST', 'PATCH', 'PUT', 'DELETE']);

function rejected(): ForbiddenException {
  return new ForbiddenException({
    code: 'CSRF_ORIGIN_REJECTED',
    message: 'The request origin is not allowed',
  });
}

/**
 * Defense in depth for cookie authentication (ARCH-037): every mutating
 * request must carry an `Origin` (or `Referer`) belonging to `APP_ORIGINS`.
 * Missing or foreign origins are rejected with 403 `CSRF_ORIGIN_REJECTED`;
 * GET/HEAD/OPTIONS stay exempt.
 */
@Injectable()
export class CsrfOriginGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();

    if (!MUTATING_METHODS.has(request.method.toUpperCase())) {
      return true;
    }

    const origin = this.requestOrigin(request);

    if (!origin || !this.allowedOrigins().has(origin)) {
      throw rejected();
    }

    return true;
  }

  /** Reads the origin from `Origin`, falling back to a full `Referer` URL. */
  private requestOrigin(request: Request): string | null {
    const origin = request.header('origin');

    if (origin) {
      return origin === 'null' ? null : origin;
    }

    const referer = request.header('referer');

    if (!referer) {
      return null;
    }

    try {
      return new URL(referer).origin;
    } catch {
      return null;
    }
  }

  private allowedOrigins(): Set<string> {
    const { appOrigins } = this.config.getOrThrow<AppConfig>('app');

    return new Set(
      appOrigins.flatMap((value) => {
        try {
          return [new URL(value).origin];
        } catch {
          return [];
        }
      }),
    );
  }
}
