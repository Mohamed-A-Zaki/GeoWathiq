import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const backendRoot = resolve(__dirname, '../..');
const mainEntry = join(backendRoot, 'dist', 'main.js');

const VALID_DATABASE_URL =
  'postgres://geowathiq:db-password-value@localhost:5432/geowathiq_test';
const VALID_JWT_SECRET = '0123456789abcdef0123456789abcdef';

const APP_ENV_KEYS = [
  'NODE_ENV',
  'PORT',
  'DATABASE_URL',
  'JWT_SECRET',
  'SESSION_IDLE_MINUTES',
  'SESSION_ABSOLUTE_HOURS',
  'SESSION_TOUCH_INTERVAL_SECONDS',
  'COOKIE_SECURE',
  'ALLOWED_ORIGINS',
  'APP_ORIGINS',
  'UPLOADS_DIR',
  'LOG_DIR',
  'LOG_LEVEL',
  'LOG_RETENTION_DAYS',
];

function buildChildEnv(overrides: Record<string, string>): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env };
  for (const key of APP_ENV_KEYS) {
    delete env[key];
  }
  return { ...env, ...overrides };
}

function runStartup(overrides: Record<string, string>): {
  status: number | null;
  output: string;
} {
  const cwd = mkdtempSync(join(tmpdir(), 'geowathiq-boot-'));
  try {
    const result = spawnSync(process.execPath, [mainEntry], {
      cwd,
      env: buildChildEnv(overrides),
      encoding: 'utf8',
      timeout: 20000,
    });
    return {
      status: result.status,
      output: `${result.stdout ?? ''}\n${result.stderr ?? ''}`,
    };
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

describe('Startup configuration fail-fast (e2e)', () => {
  beforeAll(() => {
    expect(existsSync(mainEntry)).toBe(true);
  });

  it('exits non-zero naming a missing DATABASE_URL without echoing other secrets', () => {
    const result = runStartup({ JWT_SECRET: VALID_JWT_SECRET });

    expect(result.status).not.toBe(0);
    expect(result.status).not.toBeNull();
    expect(result.output).toContain('DATABASE_URL is required');
    expect(result.output).not.toContain(VALID_JWT_SECRET);
  });

  it('exits non-zero naming a missing JWT_SECRET', () => {
    const result = runStartup({ DATABASE_URL: VALID_DATABASE_URL });

    expect(result.status).not.toBe(0);
    expect(result.output).toContain('JWT_SECRET is required');
    expect(result.output).not.toContain('db-password-value');
  });

  it('exits non-zero for a too-short JWT_SECRET without echoing its value', () => {
    const shortSecret = 'short-secret-value-never-echo';
    const result = runStartup({
      DATABASE_URL: VALID_DATABASE_URL,
      JWT_SECRET: shortSecret,
    });

    expect(result.status).not.toBe(0);
    expect(result.output).toContain('JWT_SECRET must be at least 32 bytes');
    expect(result.output).not.toContain(shortSecret);
  });

  it('exits non-zero for an invalid DATABASE_URL without echoing credentials', () => {
    const badUrl = 'mysql://user:my-db-secret@localhost:3306/geowathiq';
    const result = runStartup({
      DATABASE_URL: badUrl,
      JWT_SECRET: VALID_JWT_SECRET,
    });

    expect(result.status).not.toBe(0);
    expect(result.output).toContain(
      'DATABASE_URL must be a valid PostgreSQL connection URL',
    );
    expect(result.output).not.toContain('my-db-secret');
  });

  it('requires ALLOWED_ORIGINS in production', () => {
    const result = runStartup({
      NODE_ENV: 'production',
      DATABASE_URL: VALID_DATABASE_URL,
      JWT_SECRET: VALID_JWT_SECRET,
    });

    expect(result.status).not.toBe(0);
    expect(result.output).toContain(
      'ALLOWED_ORIGINS is required in production',
    );
    expect(result.output).not.toContain(VALID_JWT_SECRET);
  });
});
