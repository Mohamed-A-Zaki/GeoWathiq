import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import {
  assertTestDatabaseReady,
  requireTestDatabaseUrl,
} from './helpers/test-database';

const backendRoot = resolve(__dirname, '../..');

function runMigrationScript(envOverrides: Record<string, string>): {
  status: number | null;
  output: string;
} {
  const result = spawnSync('yarn --silent migration:show', {
    cwd: backendRoot,
    env: { ...process.env, ...envOverrides },
    encoding: 'utf8',
    timeout: 30000,
    shell: true,
  });

  return {
    status: result.status,
    output: [
      result.stdout ?? '',
      result.stderr ?? '',
      result.error ? String(result.error) : '',
    ].join('\n'),
  };
}

describe('Database migration tooling (e2e)', () => {
  it('migration:show loads the validated data source and reports migration state', async () => {
    const testDatabaseUrl = requireTestDatabaseUrl();
    await assertTestDatabaseReady(testDatabaseUrl);

    const result = runMigrationScript({ DATABASE_URL: testDatabaseUrl });

    expect(result.status).toBe(0);
    expect(result.output).toMatch(
      /\[(X| )\]\s+(?:\d+\s+)?InitialSchema1797498845268/,
    );

    const password = new URL(testDatabaseUrl).password;
    if (password.length >= 4) {
      expect(result.output).not.toContain(password);
    }
  });

  it('exits non-zero naming a missing DATABASE_URL without echoing secrets', () => {
    const result = runMigrationScript({
      DATABASE_URL: '   ',
      JWT_SECRET: 'migration-missing-secret-never-echo',
    });

    expect(result.status).not.toBe(0);
    expect(result.status).not.toBeNull();
    expect(result.output).toContain('DATABASE_URL is required');
    expect(result.output).not.toContain('migration-missing-secret-never-echo');
  });

  it('exits non-zero for a malformed DATABASE_URL without echoing credentials', () => {
    const secret = 'migration-malformed-secret-never-echo';
    const result = runMigrationScript({
      DATABASE_URL: `mysql://user:${secret}@localhost:3306/geowathiq`,
      JWT_SECRET: '0123456789abcdef0123456789abcdef',
    });

    expect(result.status).not.toBe(0);
    expect(result.status).not.toBeNull();
    expect(result.output).toContain(
      'DATABASE_URL must be a valid PostgreSQL connection URL',
    );
    expect(result.output).not.toContain(secret);
  });
});
