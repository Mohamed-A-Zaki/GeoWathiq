import { registerAs } from '@nestjs/config';

export interface AppConfig {
  port: number;
  databaseUrl: string;
  jwtSecret: string;
  cookieSecure: boolean;
  appOrigins: string[];
  uploadsDir: string;
}

/**
 * Typed application configuration, exposed under the `app` namespace.
 * Required values are checked at boot by `validateEnv` before this runs.
 */
export const appConfig = registerAs('app', (): AppConfig => ({
  port: Number.parseInt(process.env.PORT ?? '3000', 10),
  databaseUrl: process.env.DATABASE_URL ?? '',
  jwtSecret: process.env.JWT_SECRET ?? '',
  // The session cookie is only marked `Secure` when the app is served over
  // HTTPS (TDR-009); local development runs over HTTP.
  cookieSecure: process.env.COOKIE_SECURE === 'true',
  appOrigins: (process.env.APP_ORIGINS ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0),
  uploadsDir: process.env.UPLOADS_DIR ?? '',
}));
