import { randomBytes } from 'node:crypto';
import * as argon2 from 'argon2';
import type { AppConfig } from '../../config/configuration';

export interface Argon2SeedParameters {
  memoryKib: number;
  timeCost: number;
  parallelism: number;
  hashLength: number;
  saltLength: number;
}

export interface SeedValidationIssue {
  variable: string;
  code: string;
}

/**
 * Seed-only environment validation error. It names the invalid seed variable
 * and the TASK-008 validation code, never the value itself.
 */
export class SeedValidationError extends Error {
  constructor(messagePrefix: string, issues: SeedValidationIssue[]) {
    const details = issues
      .map((issue) => `${issue.variable}: ${issue.code}`)
      .join('; ');
    super(`${messagePrefix}: ${details}`);
    this.name = 'SeedValidationError';
  }
}

/** Non-secret Argon2id parameter summary recorded in command output. */
export function argon2ParametersFromConfig(
  config: AppConfig,
): Argon2SeedParameters {
  return {
    memoryKib: config.argon2MemoryKib,
    timeCost: config.argon2TimeCost,
    parallelism: config.argon2Parallelism,
    hashLength: config.argon2HashLength,
    saltLength: config.argon2SaltLength,
  };
}

/**
 * Hashes one password with Argon2id using the validated runtime parameters
 * (TDR-018), matching `PasswordHasher`. The plain text only lives for the call
 * duration and is never logged.
 */
export async function hashPasswordWithArgon2id(
  password: string,
  config: AppConfig,
): Promise<string> {
  const parameters = argon2ParametersFromConfig(config);

  return argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: parameters.memoryKib,
    timeCost: parameters.timeCost,
    parallelism: parameters.parallelism,
    hashLength: parameters.hashLength,
    salt: randomBytes(parameters.saltLength),
  });
}

/**
 * Formats a seed failure for stderr without ever including known secrets,
 * Argon2id hashes, or database credentials from a connection URL.
 */
export function sanitizeSeedError(
  error: unknown,
  secrets: readonly (string | undefined)[] = [],
): string {
  let message = error instanceof Error ? error.message : String(error);

  for (const secret of secrets) {
    if (secret && secret.length > 0) {
      message = message.split(secret).join('[redacted]');
    }
  }

  return message
    .replace(/\$argon2[^\s'"`,;)]*/g, '[redacted]')
    .replace(/(postgres(?:ql)?:\/\/[^:\s]+:)[^@\s]+@/gi, '$1[redacted]@');
}
