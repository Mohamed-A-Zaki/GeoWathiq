import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import {
  parseLogFileName,
  parseLogOpsConfig,
  resolveLogPathInside,
  rotateLogs,
} from '../../scripts/ops/logs';

const BACKEND_ROOT = path.resolve(__dirname, '../..');
const TS_NODE_BIN = path.join(
  BACKEND_ROOT,
  'node_modules',
  'ts-node',
  'dist',
  'bin.js',
);
const ROTATE_SCRIPT = path.join(
  BACKEND_ROOT,
  'scripts',
  'ops',
  'rotate-logs.ts',
);

function runRotateCli(env: NodeJS.ProcessEnv): {
  status: number | null;
  stdout: string;
  stderr: string;
} {
  const result = spawnSync(process.execPath, [TS_NODE_BIN, ROTATE_SCRIPT], {
    cwd: BACKEND_ROOT,
    env,
    encoding: 'utf8',
    timeout: 60000,
    windowsHide: true,
  });
  return {
    status: result.status,
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? '',
  };
}

function utcDateDaysAgo(days: number): string {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
}

describe('log rotation and retention operations', () => {
  let workDir: string;
  let logDir: string;
  let outsideDir: string;

  beforeEach(() => {
    workDir = mkdtempSync(path.join(tmpdir(), 'geowathiq-log-ops-'));
    logDir = path.join(workDir, 'logs');
    outsideDir = path.join(workDir, 'outside');
    mkdirSync(logDir, { recursive: true });
    mkdirSync(outsideDir, { recursive: true });
  });

  afterEach(() => {
    rmSync(workDir, { recursive: true, force: true });
  });

  it('deletes only expired matching files inside LOG_DIR, compresses completed days, and reports counts', async () => {
    const now = new Date('2026-12-18T12:00:00.000Z');
    const expiredPlain = 'expired-plain-log-'.repeat(10);
    const expiredGzip = Buffer.from('expired-gzip-log-'.repeat(10));
    const expiredOverflow = 'expired-overflow-'.repeat(5);
    const recentPlain = 'recent-plain-log-'.repeat(20);
    const recentOverflow = 'recent-overflow-'.repeat(5);
    const boundaryPlain = 'boundary-plain-log-'.repeat(8);
    const todayPlain = '{"level":"info","event":"today"}\n';

    writeFileSync(path.join(logDir, 'app-2026-09-18.log'), expiredPlain);
    writeFileSync(path.join(logDir, 'app-2026-09-18.1.log.gz'), expiredGzip);
    writeFileSync(
      path.join(logDir, 'app-2026-09-18.overflow.log'),
      expiredOverflow,
    );
    writeFileSync(path.join(logDir, 'app-2026-12-10.log'), recentPlain);
    writeFileSync(
      path.join(logDir, 'app-2026-12-11.overflow.log'),
      recentOverflow,
    );
    writeFileSync(path.join(logDir, 'app-2026-09-19.log'), boundaryPlain);
    writeFileSync(path.join(logDir, 'app-2026-12-18.log'), todayPlain);

    writeFileSync(path.join(logDir, 'old-2020-01-01.log'), 'non-matching');
    writeFileSync(path.join(logDir, 'app-2025-02-31.log'), 'invalid date');
    writeFileSync(path.join(logDir, 'notes.txt'), 'keep me');
    mkdirSync(path.join(logDir, 'app-2026-01-01.log.d'), { recursive: true });
    const outsideFile = path.join(outsideDir, 'app-2020-01-01.log');
    writeFileSync(outsideFile, 'outside file must stay');

    const summary = await rotateLogs({ logDir, retentionDays: 90, now });

    expect(summary.cutoffDate).toBe('2026-09-19');
    expect(summary.today).toBe('2026-12-18');
    expect(summary.deletedCount).toBe(3);
    expect(summary.deletedBytes).toBe(
      Buffer.byteLength(expiredPlain) +
        expiredGzip.length +
        Buffer.byteLength(expiredOverflow),
    );
    expect(summary.compressedCount).toBe(3);
    expect(summary.ignoredCount).toBe(4);
    expect(summary.freedBytes).toBeGreaterThanOrEqual(summary.deletedBytes);

    expect(existsSync(path.join(logDir, 'app-2026-09-18.log'))).toBe(false);
    expect(existsSync(path.join(logDir, 'app-2026-09-18.1.log.gz'))).toBe(
      false,
    );
    expect(existsSync(path.join(logDir, 'app-2026-09-18.overflow.log'))).toBe(
      false,
    );
    expect(existsSync(path.join(logDir, 'app-2026-12-18.log'))).toBe(true);
    expect(existsSync(path.join(logDir, 'app-2026-12-10.log'))).toBe(false);
    expect(existsSync(path.join(logDir, 'app-2026-12-10.log.gz'))).toBe(true);
    expect(
      existsSync(path.join(logDir, 'app-2026-12-11.overflow.log.gz')),
    ).toBe(true);
    expect(existsSync(path.join(logDir, 'app-2026-09-19.log.gz'))).toBe(true);

    for (const [file, expected] of [
      ['app-2026-12-10.log.gz', recentPlain],
      ['app-2026-12-11.overflow.log.gz', recentOverflow],
      ['app-2026-09-19.log.gz', boundaryPlain],
    ] as const) {
      expect(
        gunzipSync(readFileSync(path.join(logDir, file))).toString('utf8'),
      ).toBe(expected);
    }

    expect(readFileSync(path.join(logDir, 'app-2026-12-18.log'), 'utf8')).toBe(
      todayPlain,
    );
    expect(readFileSync(path.join(logDir, 'old-2020-01-01.log'), 'utf8')).toBe(
      'non-matching',
    );
    expect(readFileSync(path.join(logDir, 'notes.txt'), 'utf8')).toBe(
      'keep me',
    );
    expect(existsSync(path.join(logDir, 'app-2025-02-31.log'))).toBe(true);
    expect(readFileSync(outsideFile, 'utf8')).toBe('outside file must stay');
    expect(readdirSync(outsideDir)).toEqual(['app-2020-01-01.log']);
  });

  it('rotates through the CLI with default 90-day retention and never prints log content', () => {
    const secretMarker = 'LOG_SECRET_CONTENT_MARKER_9f21';
    const expiredStamp = utcDateDaysAgo(120);
    const recentStamp = utcDateDaysAgo(10);
    const todayStamp = utcDateDaysAgo(0);

    writeFileSync(path.join(logDir, `app-${expiredStamp}.log`), secretMarker);
    writeFileSync(path.join(logDir, `app-${recentStamp}.log`), secretMarker);
    writeFileSync(path.join(logDir, `app-${todayStamp}.log`), secretMarker);
    const outsideFile = path.join(outsideDir, `app-${expiredStamp}.log`);
    writeFileSync(outsideFile, 'outside');

    const env: NodeJS.ProcessEnv = { ...process.env, LOG_DIR: logDir };
    delete env.LOG_RETENTION_DAYS;

    const result = runRotateCli(env);

    expect(result.status).toBe(0);
    expect(result.stderr).toBe('');
    expect(result.stdout).not.toContain(secretMarker);
    expect(result.stderr).not.toContain(secretMarker);
    const summary = JSON.parse(result.stdout) as {
      retentionDays: number;
      deletedCount: number;
      compressedCount: number;
      freedBytes: number;
    };
    expect(summary.retentionDays).toBe(90);
    expect(summary.deletedCount).toBe(1);
    expect(summary.compressedCount).toBe(1);
    expect(summary.freedBytes).toBeGreaterThan(0);

    expect(existsSync(path.join(logDir, `app-${expiredStamp}.log`))).toBe(
      false,
    );
    expect(existsSync(path.join(logDir, `app-${recentStamp}.log`))).toBe(false);
    expect(existsSync(path.join(logDir, `app-${recentStamp}.log.gz`))).toBe(
      true,
    );
    expect(existsSync(path.join(logDir, `app-${todayStamp}.log`))).toBe(true);
    expect(readFileSync(outsideFile, 'utf8')).toBe('outside');
  });

  it('rejects paths outside LOG_DIR and unsafe log configuration', () => {
    expect(() => resolveLogPathInside(logDir, '../outside.log')).toThrow(
      /escapes LOG_DIR/,
    );
    expect(() => resolveLogPathInside(logDir, outsideDir)).toThrow(
      /escapes LOG_DIR/,
    );
    expect(() =>
      resolveLogPathInside(logDir, 'nested/app-2026-01-01.log'),
    ).toThrow(/escapes LOG_DIR/);
    expect(resolveLogPathInside(logDir, 'app-2026-01-01.log')).toBe(
      path.join(path.resolve(logDir), 'app-2026-01-01.log'),
    );

    expect(() => parseLogOpsConfig({})).not.toThrow();
    expect(parseLogOpsConfig({})).toEqual({
      logDir: path.resolve('./logs'),
      retentionDays: 90,
    });
    expect(() => parseLogOpsConfig({ LOG_RETENTION_DAYS: '0' })).toThrow(
      /LOG_RETENTION_DAYS/,
    );
    expect(() => parseLogOpsConfig({ LOG_RETENTION_DAYS: 'abc' })).toThrow(
      /LOG_RETENTION_DAYS/,
    );
    expect(() =>
      parseLogOpsConfig({ LOG_DIR: path.parse(process.cwd()).root }),
    ).toThrow(/LOG_DIR/);

    expect(parseLogFileName('app-2026-12-18.log')).toEqual({
      dateStamp: '2026-12-18',
      isGzip: false,
    });
    expect(parseLogFileName('app-2026-12-18.overflow.log.gz')).toEqual({
      dateStamp: '2026-12-18',
      isGzip: true,
    });
    expect(parseLogFileName('app-2026-02-31.log')).toBeNull();
    expect(parseLogFileName('../app-2026-12-18.log')).toBeNull();
    expect(parseLogFileName('other.log')).toBeNull();
  });

  it('fails without deleting anything when LOG_DIR is missing', async () => {
    const missingDir = path.join(workDir, 'missing-logs');
    await expect(
      rotateLogs({ logDir: missingDir, retentionDays: 90 }),
    ).rejects.toThrow(/LOG_DIR/);
    expect(existsSync(missingDir)).toBe(false);
  });
});
