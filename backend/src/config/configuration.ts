import { registerAs } from '@nestjs/config';
import { parseEnv } from './env.validation';

export type NodeEnvironment = 'development' | 'test' | 'production';
export type LogLevel = 'error' | 'warn' | 'info' | 'debug';

export const DEFAULT_ASSISTANT_MODEL = 'openai/gpt-oss-120b';
export const DEFAULT_ASSISTANT_PENDING_ACTION_TTL_MINUTES = 30;

export interface AssistantConfig {
  model: string;
  /** Whether an explicitly configured `ASSISTANT_MODEL` has the required shape. */
  modelValid: boolean;
  /** Groq Cloud API key from `GROQ_API_KEY`; `null` when unset. Never log or return it. */
  groqApiKey: string | null;
  pendingActionTtlMinutes: number;
}

/**
 * Explicit "assistant configured" check: the model must be valid and non-empty
 * and a non-blank Groq API key must be present. Missing or malformed
 * configuration yields the assistant-unavailable behavior instead of stopping
 * the backend.
 */
export function isAssistantConfigured(assistant: AssistantConfig): boolean {
  return (
    assistant.groqApiKey !== null &&
    assistant.groqApiKey.trim() !== '' &&
    assistant.modelValid === true &&
    assistant.model.trim() !== ''
  );
}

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
  assistant: AssistantConfig;
}

/**
 * Typed application configuration, exposed under the `app` namespace.
 * `parseEnv` validates the environment first and fails startup on any missing
 * or invalid key without ever echoing a secret value.
 */
export const appConfig = registerAs('app', (): AppConfig =>
  parseEnv(process.env),
);
