import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { DataSource, type EntityManager, type Repository } from 'typeorm';
import { countCodePoints } from '../../../common/validation/rules';
import { AssistantMemory } from '../entities/assistant-memory.entity';

/** Maximum size of the compact per-user memory summary in Unicode code points. */
export const ASSISTANT_MEMORY_SUMMARY_MAX_LENGTH = 2_000;

/** Raised when the locked memory read fails, before any update runs. */
export class AssistantMemoryReadError extends Error {
  constructor(cause?: unknown) {
    super('Assistant memory could not be read.', { cause });
    this.name = 'AssistantMemoryReadError';
  }
}

/** Result of one pure memory transformation inside the per-user lock. */
export interface AssistantMemoryMutation<T> {
  readonly nextSummary: string | null;
  readonly value: T;
}

const REDACTED = '[REDACTED]';
const JWT_PATTERN = /eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g;
const BEARER_PATTERN = /\bBearer\s+[A-Za-z0-9._~+/-]+=*/gi;
const OPENCODE_KEY_PATTERN = /\boc_sk_[A-Za-z0-9_-]+\b/g;
const PREFIXED_KEY_PATTERN =
  /\b(?:sk|pk|rk)[-_](?:live_|test_)?[A-Za-z0-9_-]{8,}\b/g;
const PRIVATE_KEY_BLOCK_PATTERN =
  /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g;
const AUTHORIZATION_HEADER_PATTERN =
  /\b(authorization)\b(\s*[:=：]\s*)("[^"\r\n]*"|'[^'\r\n]*'|[^\r\n,;]+)/gi;
const SESSION_COOKIE_PATTERN = /\b(gw_session)\b(\s*=\s*)([^;\s]+)/gi;
const CREDENTIAL_ASSIGNMENT_PATTERN =
  /\b(password|passwd|pwd|passcode|secret|token|api[_-]?key|apikey|access[_-]?token|refresh[_-]?token|auth[_-]?token|session[_-]?token|credential|credentials|cookie|session|jwt|private[_-]?key|client[_-]?secret)\b(\s*(?:[:=：]|is\b)\s*)("[^"\r\n]*"|'[^'\r\n]*'|[^\s,;]+)/gi;
const ARABIC_CREDENTIAL_ASSIGNMENT_PATTERN =
  /(كلمة\s*(?:المرور|السر)|الرقم\s*السري|الرمز\s*السري|رمز\s*الدخول|التوكن|مفتاح\s*(?:API|الواجهة|البرمجة)|بيانات\s*الدخول)(\s*(?:[:=：]|هو\b|هي\b)\s*)("[^"\r\n]*"|'[^'\r\n]*'|[^\s,;،]+)/gi;
const URL_CREDENTIAL_PATTERN =
  /\b([a-z][a-z0-9+.-]*:\/\/)([^/\s:@]+):([^/\s@]+)@/gi;

/** Shape returned by memory reads and mutations (PRD-054). */
export interface AssistantMemoryState {
  summary: string;
  updatedAt: string | null;
}

/** The empty memory state used when no row exists or after clearing. */
export const EMPTY_ASSISTANT_MEMORY: Readonly<AssistantMemoryState> =
  Object.freeze({
    summary: '',
    updatedAt: null,
  });

interface AssistantMemoryRow {
  summary: string;
  updatedAt: Date | string;
}

interface SecretCollector {
  values: Set<string>;
}

function unquote(value: string): string {
  if (value.length >= 2) {
    const first = value[0];
    const last = value[value.length - 1];
    if ((first === '"' && last === '"') || (first === "'" && last === "'")) {
      return value.slice(1, -1);
    }
  }
  return value;
}

function rememberSecret(collector: SecretCollector, value: string): void {
  const trimmed = unquote(value).trim();
  if (
    trimmed.length >= 4 &&
    trimmed !== REDACTED &&
    trimmed !== `Bearer ${REDACTED}`
  ) {
    collector.values.add(trimmed);
  }
}

/**
 * Replaces secret-like values with `[REDACTED]` while preserving readable
 * memory text. Covers passwords/credentials assignments, API keys, JWTs,
 * bearer/authorization headers, session cookies, private keys, and URL
 * credentials in English and Arabic.
 */
export function sanitizeMemorySummary(value: string): string {
  const collector: SecretCollector = { values: new Set<string>() };

  let sanitized = value
    .replace(PRIVATE_KEY_BLOCK_PATTERN, REDACTED)
    .replace(JWT_PATTERN, (match) => {
      rememberSecret(collector, match);
      return REDACTED;
    })
    .replace(OPENCODE_KEY_PATTERN, (match) => {
      rememberSecret(collector, match);
      return REDACTED;
    })
    .replace(PREFIXED_KEY_PATTERN, (match) => {
      rememberSecret(collector, match);
      return REDACTED;
    })
    .replace(BEARER_PATTERN, (match) => {
      const token = match.replace(/^Bearer\s+/i, '');
      rememberSecret(collector, token);
      return `Bearer ${REDACTED}`;
    })
    .replace(
      AUTHORIZATION_HEADER_PATTERN,
      (_match: string, label: string, separator: string, raw: string) => {
        rememberSecret(collector, raw);
        return `${label}${separator}${REDACTED}`;
      },
    )
    .replace(
      SESSION_COOKIE_PATTERN,
      (_match: string, label: string, separator: string, raw: string) => {
        rememberSecret(collector, raw);
        return `${label}${separator}${REDACTED}`;
      },
    )
    .replace(
      CREDENTIAL_ASSIGNMENT_PATTERN,
      (_match: string, label: string, separator: string, raw: string) => {
        rememberSecret(collector, raw);
        return `${label}${separator}${REDACTED}`;
      },
    )
    .replace(
      ARABIC_CREDENTIAL_ASSIGNMENT_PATTERN,
      (_match: string, label: string, separator: string, raw: string) => {
        rememberSecret(collector, raw);
        return `${label}${separator}${REDACTED}`;
      },
    )
    .replace(URL_CREDENTIAL_PATTERN, (match, scheme: string, user: string) => {
      rememberSecret(collector, user);
      return `${scheme}${user}:${REDACTED}@`;
    });

  const secretValues = Array.from(collector.values).sort(
    (left, right) => right.length - left.length,
  );
  for (const secret of secretValues) {
    const escaped = secret.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    sanitized = sanitized.replace(new RegExp(escaped, 'g'), REDACTED);
  }

  return sanitized;
}

function summaryValidationError(
  code: string,
  message: string,
): BadRequestException {
  return new BadRequestException({
    code: 'VALIDATION_FAILED',
    message: 'Validation failed',
    details: [
      {
        field: 'summary',
        code,
        message,
      },
    ],
  });
}

function validateAndSanitizeSummary(summary: unknown): string {
  if (typeof summary !== 'string') {
    throw summaryValidationError('SUMMARY_INVALID', 'Summary must be a string');
  }

  if (countCodePoints(summary.trim()) > ASSISTANT_MEMORY_SUMMARY_MAX_LENGTH) {
    throw summaryValidationError(
      'SUMMARY_LENGTH',
      `Summary must be at most ${ASSISTANT_MEMORY_SUMMARY_MAX_LENGTH} characters`,
    );
  }

  const sanitized = sanitizeMemorySummary(summary.trim());
  if (countCodePoints(sanitized) > ASSISTANT_MEMORY_SUMMARY_MAX_LENGTH) {
    throw summaryValidationError(
      'SUMMARY_LENGTH',
      `Summary must be at most ${ASSISTANT_MEMORY_SUMMARY_MAX_LENGTH} characters`,
    );
  }

  return sanitized;
}

function toIsoString(value: Date | string): string {
  return value instanceof Date
    ? value.toISOString()
    : new Date(value).toISOString();
}

/**
 * Owner-scoped assistant memory storage (TDR-030, DB-022, PRD-054). Every
 * query is scoped by the caller's user id; there is at most one row per user,
 * created lazily on first write. Secrets are stripped on both write and read,
 * and no memory content is ever logged.
 */
@Injectable()
export class AssistantMemoryService {
  constructor(@Inject(DataSource) private readonly dataSource: DataSource) {}

  private repository(): Repository<AssistantMemory> {
    return this.dataSource.getRepository(AssistantMemory);
  }

  private async withUserMemoryLock<T>(
    userId: string,
    operation: (manager: EntityManager) => Promise<T>,
  ): Promise<T> {
    return this.dataSource.transaction(async (manager) => {
      await manager.query(
        `SELECT pg_advisory_xact_lock(hashtextextended($1, 0))`,
        [userId],
      );
      return operation(manager);
    });
  }

  /** Reads the sanitized summary for a user; a missing row means `''`. */
  async getSummary(userId: string): Promise<string> {
    const row = await this.repository().findOne({ where: { userId } });
    return row ? sanitizeMemorySummary(row.summary) : '';
  }

  /** Reads the owner-visible memory state without creating a row. */
  async getMemory(userId: string): Promise<AssistantMemoryState> {
    const row = await this.repository().findOne({ where: { userId } });
    if (!row) {
      return { ...EMPTY_ASSISTANT_MEMORY };
    }

    return {
      summary: sanitizeMemorySummary(row.summary),
      updatedAt: toIsoString(row.updatedAt),
    };
  }

  /**
   * Validates, sanitizes, and upserts the single memory row for a user.
   */
  async setSummary(
    userId: string,
    summary: string,
  ): Promise<AssistantMemoryState> {
    const sanitized = validateAndSanitizeSummary(summary);
    return this.withUserMemoryLock(userId, async (manager) => {
      const rows = await manager
        .getRepository(AssistantMemory)
        .query<AssistantMemoryRow[]>(
          `INSERT INTO "assistant_memories" ("user_id", "summary", "created_at", "updated_at")
           VALUES ($1, $2, now(), now())
           ON CONFLICT ("user_id") DO UPDATE
           SET "summary" = EXCLUDED."summary", "updated_at" = now()
           RETURNING "summary", "updated_at" AS "updatedAt"`,
          [userId, sanitized],
        );
      const row = rows[0];

      return {
        summary: row ? sanitizeMemorySummary(row.summary) : sanitized,
        updatedAt: row ? toIsoString(row.updatedAt) : new Date().toISOString(),
      };
    });
  }

  /**
   * Applies a pure transform to a user's current sanitized summary inside a
   * per-user transaction lock, then writes the result in the same transaction.
   * `nextSummary: null` leaves memory untouched; an empty result deletes the
   * row (the same stored state as `clear`).
   */
  async mutateSummary<T>(
    userId: string,
    transform: (currentSummary: string) => AssistantMemoryMutation<T>,
  ): Promise<T> {
    return this.withUserMemoryLock(userId, async (manager) => {
      const repository = manager.getRepository(AssistantMemory);
      let currentSummary: string;
      try {
        const row = await repository.findOne({ where: { userId } });
        currentSummary = row ? sanitizeMemorySummary(row.summary) : '';
      } catch (error) {
        throw new AssistantMemoryReadError(error);
      }

      const mutation = transform(currentSummary);
      if (mutation.nextSummary === null) {
        return mutation.value;
      }

      const sanitized = validateAndSanitizeSummary(mutation.nextSummary);
      if (sanitized === '') {
        await repository.delete({ userId });
      } else {
        await repository.query(
          `INSERT INTO "assistant_memories" ("user_id", "summary", "created_at", "updated_at")
           VALUES ($1, $2, now(), now())
           ON CONFLICT ("user_id") DO UPDATE
           SET "summary" = EXCLUDED."summary", "updated_at" = now()`,
          [userId, sanitized],
        );
      }
      return mutation.value;
    });
  }

  /**
   * Deletes only the user's memory row; conversations and messages are never
   * touched. Clearing when no row exists is a no-op.
   */
  async clear(userId: string): Promise<void> {
    await this.withUserMemoryLock(userId, async (manager) => {
      await manager.getRepository(AssistantMemory).delete({ userId });
    });
  }

  /**
   * Returns the sanitized summary to inject into a turn prompt, or `''` when
   * there is no memory to inject.
   */
  async getPromptContext(userId: string): Promise<string> {
    return this.getSummary(userId);
  }
}
