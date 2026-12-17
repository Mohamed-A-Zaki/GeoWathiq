import {
  existsSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  redactLogFields,
  redactString,
  StructuredLogger,
} from '../../src/common/interceptors/structured-logger';

const JWT =
  'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIwMTkyZjBjNCJ9.c2lnbmF0dXJlLXNlY3JldA';
const SECRET_PASSWORD = 'VerySecret!Passw0rd';
const SECRET_HASH = '$argon2id$v=19$m=19456,t=2,p=1$c2FsdA$hashvalue';
const SECRET_COOKIE = 'gw_session=cookie-secret-value';

function tempDir(): string {
  return mkdtempSync(join(tmpdir(), 'geowathiq-logger-test-'));
}

function readAll(dir: string): string {
  return readdirSync(dir)
    .filter((name) => name.endsWith('.log'))
    .map((name) => readFileSync(join(dir, name), 'utf8'))
    .join('');
}

describe('Structured logging redaction and retention', () => {
  const createdDirs: string[] = [];

  afterEach(() => {
    while (createdDirs.length > 0) {
      const dir = createdDirs.pop();
      if (dir) {
        rmSync(dir, { recursive: true, force: true });
      }
    }
    jest.restoreAllMocks();
  });

  function makeDir(): string {
    const dir = tempDir();
    createdDirs.push(dir);
    return dir;
  }

  it('redacts passwords, hashes, cookies, JWTs, Authorization headers, and request bodies', () => {
    const fields = {
      username: 'ali',
      password: SECRET_PASSWORD,
      newPassword: 'AnotherSecret!123',
      passwordHash: SECRET_HASH,
      cookie: SECRET_COOKIE,
      authorization: `Bearer ${JWT}`,
      jwt: JWT,
      body: { username: 'ali', password: SECRET_PASSWORD },
      headers: {
        cookie: SECRET_COOKIE,
        'set-cookie': `${SECRET_COOKIE}; HttpOnly`,
        authorization: `Bearer ${JWT}`,
      },
      nested: { password_hash: SECRET_HASH, note: 'safe-note' },
      message: `failed with ${JWT} and ${SECRET_COOKIE}`,
    };

    const sanitized = redactLogFields(fields);

    expect(sanitized.username).toBe('ali');
    expect(sanitized.password).toBe('[REDACTED]');
    expect(sanitized.newPassword).toBe('[REDACTED]');
    expect(sanitized.passwordHash).toBe('[REDACTED]');
    expect(sanitized.cookie).toBe('[REDACTED]');
    expect(sanitized.authorization).toBe('[REDACTED]');
    expect(sanitized.jwt).toBe('[REDACTED]');
    expect(sanitized.body).toBe('[REDACTED]');
    expect(sanitized.headers).toEqual({
      cookie: '[REDACTED]',
      'set-cookie': '[REDACTED]',
      authorization: '[REDACTED]',
    });
    expect(sanitized.nested).toEqual({
      password_hash: '[REDACTED]',
      note: 'safe-note',
    });

    const serialized = JSON.stringify(sanitized);
    expect(serialized).not.toContain(SECRET_PASSWORD);
    expect(serialized).not.toContain('AnotherSecret!123');
    expect(serialized).not.toContain(SECRET_HASH);
    expect(serialized).not.toContain('cookie-secret-value');
    expect(serialized).not.toContain(JWT);
  });

  it('redacts token-like values in free-form strings', () => {
    const redacted = redactString(
      `auth Bearer abc.def.ghi jwt ${JWT} cookie=${SECRET_COOKIE}`,
    );

    expect(redacted).toContain('Bearer [REDACTED]');
    expect(redacted).toContain('[REDACTED]');
    expect(redacted).not.toContain('abc.def.ghi');
    expect(redacted).not.toContain(JWT);
    expect(redacted).not.toContain('cookie-secret-value');
  });

  it('writes security events as redacted JSON lines to stdout and LOG_DIR', () => {
    const dir = makeDir();
    const written: string[] = [];
    jest
      .spyOn(process.stdout, 'write')
      .mockImplementation((chunk: string | Uint8Array) => {
        written.push(String(chunk));
        return true;
      });

    const logger = new StructuredLogger({
      logDir: dir,
      logLevel: 'debug',
      logRetentionDays: 90,
    });

    logger.securityEvent(
      'sign_in_failed',
      {
        requestId: 'req-1',
        username: 'ali',
        password: SECRET_PASSWORD,
        passwordHash: SECRET_HASH,
        cookie: SECRET_COOKIE,
        jwt: JWT,
        body: { password: SECRET_PASSWORD },
        note: `raw ${JWT}`,
      },
      'warn',
    );

    const stdoutText = written.join('');
    const fileText = readAll(dir);
    expect(stdoutText.length).toBeGreaterThan(0);
    expect(fileText.length).toBeGreaterThan(0);

    for (const text of [stdoutText, fileText]) {
      expect(text).not.toContain(SECRET_PASSWORD);
      expect(text).not.toContain(SECRET_HASH);
      expect(text).not.toContain('cookie-secret-value');
      expect(text).not.toContain(JWT);
    }

    const line = JSON.parse(fileText.trim()) as Record<string, unknown>;
    expect(line.timestamp).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,
    );
    expect(line).toMatchObject({
      level: 'warn',
      event: 'sign_in_failed',
      category: 'security',
      requestId: 'req-1',
      username: 'ali',
      password: '[REDACTED]',
      passwordHash: '[REDACTED]',
      cookie: '[REDACTED]',
      jwt: '[REDACTED]',
      body: '[REDACTED]',
      note: 'raw [REDACTED]',
    });
  });

  it('filters lines below LOG_LEVEL', () => {
    const dir = makeDir();
    const logger = new StructuredLogger({
      logDir: dir,
      logLevel: 'warn',
      logRetentionDays: 90,
    });

    logger.log('debug', 'debug_event');
    logger.log('info', 'info_event');
    logger.log('warn', 'warn_event', { requestId: 'r-warn' });
    logger.log('error', 'error_event', { requestId: 'r-error' });

    const text = readAll(dir);
    expect(text).not.toContain('debug_event');
    expect(text).not.toContain('info_event');
    expect(text).toContain('warn_event');
    expect(text).toContain('error_event');
  });

  it('removes log files older than LOG_RETENTION_DAYS and keeps newer/unrelated files', () => {
    const dir = makeDir();
    mkdirSync(dir, { recursive: true });
    const expired = join(dir, 'app-2000-01-01.log');
    const expiredRotated = join(dir, 'app-2000-01-02.1.log');
    const future = join(dir, 'app-2099-01-01.log');
    const unrelated = join(dir, 'operator-notes.log');
    writeFileSync(expired, '{"old":true}\n');
    writeFileSync(expiredRotated, '{"old":true}\n');
    writeFileSync(future, '{"future":true}\n');
    writeFileSync(unrelated, 'keep me\n');

    const logger = new StructuredLogger({
      logDir: dir,
      logLevel: 'info',
      logRetentionDays: 90,
    });
    logger.log('info', 'retention_probe', { requestId: 'r-retention' });

    expect(existsSync(expired)).toBe(false);
    expect(existsSync(expiredRotated)).toBe(false);
    expect(existsSync(future)).toBe(true);
    expect(existsSync(unrelated)).toBe(true);
    expect(readAll(dir)).toContain('retention_probe');
  });
});
