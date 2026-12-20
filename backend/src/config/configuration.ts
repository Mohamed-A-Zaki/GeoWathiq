import { registerAs } from '@nestjs/config';
import { parseEnv } from './env.validation';

export type NodeEnvironment = 'development' | 'test' | 'production';
export type LogLevel = 'error' | 'warn' | 'info' | 'debug';

export interface AppConfig {
  nodeEnv: NodeEnvironment;
  port: number;
  databaseUrl: string;
  jwtSecret: string;
  sessionIdleMinutes: number;
  sessionAbsoluteHours: number;
  sessionTouchIntervalSeconds: number;
  cookieSecure: boolean;
  argon2MemoryKib: number;
  argon2TimeCost: number;
  argon2Parallelism: number;
  argon2HashLength: number;
  argon2SaltLength: number;
  allowedOrigins: string[];
  /** Legacy v1 name kept until the remaining feature modules are migrated. */
  appOrigins: string[];
  uploadsDir: string;
  logDir: string;
  logLevel: LogLevel;
  logRetentionDays: number;
  isProduction: boolean;
}

/**
 * Typed application configuration, exposed under the `app` namespace.
 * `parseEnv` validates the environment first and fails startup on any missing
 * or invalid key without ever echoing a secret value.
 */
export const appConfig = registerAs('app', (): AppConfig =>
  parseEnv(process.env),
);
