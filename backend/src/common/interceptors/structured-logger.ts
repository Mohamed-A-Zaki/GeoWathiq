import { randomUUID } from 'node:crypto';
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  statSync,
  unlinkSync,
} from 'node:fs';
import { join, resolve } from 'node:path';
import type { LogLevel } from '../../config/configuration';

export type { LogLevel };

const LEVEL_WEIGHT: Record<LogLevel, number> = {
  error: 0,
  warn: 1,
  info: 2,
  debug: 3,
};

const MAX_LOG_FILE_BYTES = 10 * 1024 * 1024;
const DAY_MS = 24 * 60 * 60 * 1000;

const SENSITIVE_KEY_TOKENS = new Set([
  'password',
  'passwords',
  'passwd',
  'pwd',
  'hash',
  'hashes',
  'cookie',
  'cookies',
  'authorization',
  'token',
  'tokens',
  'jwt',
  'secret',
  'secrets',
  'csrf',
  'body',
  'requestbody',
  'rawbody',
  'payload',
  'file',
  'files',
]);

const JWT_PATTERN = /eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g;
const BEARER_PATTERN = /Bearer\s+[A-Za-z0-9._~+/-]+=*/gi;
const COOKIE_PAIR_PATTERN = /\b([A-Za-z0-9_-]+)=([^;\s]+)/g;

function splitKeyTokens(key: string): string[] {
  return key
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

export function isSensitiveKey(key: string): boolean {
  return splitKeyTokens(key).some((token) => SENSITIVE_KEY_TOKENS.has(token));
}

/** Removes JWT, bearer token, and cookie-pair values from free-form strings. */
export function redactString(value: string): string {
  return value
    .replace(JWT_PATTERN, '[REDACTED]')
    .replace(BEARER_PATTERN, 'Bearer [REDACTED]')
    .replace(COOKIE_PAIR_PATTERN, (match, name: string) => {
      const tokens = splitKeyTokens(name);
      if (
        tokens.includes('session') ||
        tokens.includes('cookie') ||
        tokens.includes('token') ||
        tokens.includes('jwt')
      ) {
        return `${name}=[REDACTED]`;
      }
      return match;
    });
}

function sanitizeValue(value: unknown, seen: WeakSet<object>): unknown {
  if (typeof value === 'string') {
    return redactString(value);
  }

  if (value === null || typeof value !== 'object') {
    return value;
  }

  if (seen.has(value)) {
    return '[Circular]';
  }
  seen.add(value);

  if (Array.isArray(value)) {
    return value.map((item) => sanitizeValue(item, seen));
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  const sanitized: Record<string, unknown> = {};
  for (const [key, child] of Object.entries(value)) {
    sanitized[key] = isSensitiveKey(key)
      ? '[REDACTED]'
      : sanitizeValue(child, seen);
  }
  return sanitized;
}

/**
 * Recursively redacts sensitive keys (password, hash, cookie, token, JWT,
 * secret, CSRF, body, payload, file) and token-like strings. This is the
 * shared guard used by the request logger and the security-event helper.
 */
export function redactLogFields(
  fields: Record<string, unknown>,
): Record<string, unknown> {
  const seen = new WeakSet<object>();
  const sanitized = sanitizeValue(fields, seen) as Record<string, unknown>;
  const result: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(sanitized)) {
    if (value !== undefined) {
      result[key] = value;
    }
  }

  return result;
}

export interface StructuredLoggerOptions {
  logDir: string;
  logLevel: LogLevel;
  logRetentionDays: number;
  now?: () => Date;
}

export interface RequestLogFields {
  event?: string;
  requestId: string;
  method: string;
  route: string;
  statusCode: number;
  durationMs: number;
  actorId?: string;
  actorRole?: string;
  errorCode?: string | null;
}

function utcDateStamp(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function safeUnlink(filePath: string): void {
  try {
    unlinkSync(filePath);
  } catch {
    // Log housekeeping must never break request handling.
  }
}

/**
 * Writes one JSON object per line to stdout and to `LOG_DIR`. Every line has a
 * UTC timestamp and level; request lines carry method, route template, status,
 * duration, actor, and error code. Sensitive fields are always redacted.
 */
export class StructuredLogger {
  private readonly logDir: string;
  private readonly minLevelWeight: number;
  private readonly retentionDays: number;
  private readonly now: () => Date;
  private dirReady = false;
  private lastCleanupDate: string | null = null;

  constructor(options: StructuredLoggerOptions) {
    this.logDir = resolve(options.logDir);
    this.minLevelWeight = LEVEL_WEIGHT[options.logLevel];
    this.retentionDays = options.logRetentionDays;
    this.now = options.now ?? (() => new Date());
  }

  isLevelEnabled(level: LogLevel): boolean {
    return LEVEL_WEIGHT[level] <= this.minLevelWeight;
  }

  log(
    level: LogLevel,
    event: string,
    fields: Record<string, unknown> = {},
  ): void {
    if (!this.isLevelEnabled(level)) {
      return;
    }

    const sanitizedFields = redactLogFields(fields);
    const record = {
      ...sanitizedFields,
      timestamp: this.now().toISOString(),
      level,
      event,
    };
    this.writeLine(`${JSON.stringify(record)}\n`);
  }

  logRequest(level: LogLevel, fields: RequestLogFields): void {
    const { event = 'http_request', ...rest } = fields;
    this.log(level, event, rest);
  }

  /**
   * Security/technical event helper. Callers pass identifiers and actions
   * only; the redaction guard strips any accidental secret or request body.
   */
  securityEvent(
    event: string,
    fields: Record<string, unknown> = {},
    level: LogLevel = 'info',
  ): void {
    this.log(level, event, { category: 'security', ...fields });
  }

  private ensureLogDir(): void {
    if (this.dirReady) {
      return;
    }

    mkdirSync(this.logDir, { recursive: true, mode: 0o700 });
    this.dirReady = true;
  }

  private cleanupExpiredLogs(today: Date): void {
    const todayStamp = utcDateStamp(today);
    if (this.lastCleanupDate === todayStamp) {
      return;
    }
    this.lastCleanupDate = todayStamp;

    try {
      this.ensureLogDir();
      const cutoffStamp = utcDateStamp(
        new Date(today.getTime() - this.retentionDays * DAY_MS),
      );

      for (const name of readdirSync(this.logDir)) {
        const match = /^app-(\d{4}-\d{2}-\d{2})(?:\.\d+)?\.log$/.exec(name);
        if (match && match[1] < cutoffStamp) {
          safeUnlink(join(this.logDir, name));
        }
      }
    } catch {
      // Retention housekeeping is best-effort.
    }
  }

  private activeLogPath(date: Date, lineBytes: number): string {
    const stamp = utcDateStamp(date);
    for (let index = 0; index < 1000; index += 1) {
      const name =
        index === 0 ? `app-${stamp}.log` : `app-${stamp}.${String(index)}.log`;
      const filePath = join(this.logDir, name);

      if (!existsSync(filePath)) {
        return filePath;
      }

      try {
        if (statSync(filePath).size + lineBytes <= MAX_LOG_FILE_BYTES) {
          return filePath;
        }
      } catch {
        return filePath;
      }
    }

    return join(this.logDir, `app-${stamp}.overflow.log`);
  }

  private writeLine(line: string): void {
    try {
      process.stdout.write(line);
    } catch {
      // Ignore stdout failures; file logging below is still attempted.
    }

    try {
      const now = this.now();
      this.ensureLogDir();
      this.cleanupExpiredLogs(now);
      const filePath = this.activeLogPath(now, Buffer.byteLength(line));
      appendFileSync(filePath, line, { encoding: 'utf8', mode: 0o600 });
    } catch {
      // Logging must never crash the request path.
    }
  }
}

/** Generates a fresh request id for callers outside the middleware path. */
export function newRequestId(): string {
  return randomUUID();
}
