import 'reflect-metadata';

import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as argon2 from 'argon2';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import net from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { finished } from 'node:stream/promises';
import request from 'supertest';
import type { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/main';
import {
  STORAGE_SERVICE,
  type StorageService,
} from '../../src/modules/storage/storage.service';
import { resolveArchiveEntryPath } from '../../scripts/ops/archive';
import { findPgTool } from '../../scripts/ops/common';
import { prepareFreshMigratedDatabase } from '../seeds/helpers/seed-test-database';
import {
  assertTestDatabaseReady,
  requireTestDatabaseUrl,
} from '../database/helpers/test-database';

// The shared runner must allow the same real CLI operations as the ops suite.
jest.setTimeout(
  jest.requireActual<{ testTimeout: number }>('./jest-e2e.json').testTimeout,
);

const BACKEND_ROOT = path.resolve(__dirname, '../..');
const TS_NODE_BIN = path.join(
  BACKEND_ROOT,
  'node_modules',
  'ts-node',
  'dist',
  'bin.js',
);
const BACKUP_SCRIPT = path.join(BACKEND_ROOT, 'scripts', 'ops', 'backup.ts');
const RESTORE_SCRIPT = path.join(BACKEND_ROOT, 'scripts', 'ops', 'restore.ts');

const ORIGIN = 'http://localhost:5173';
const PASSWORD = 'CorrectHorse1';
const SEED_TIME = new Date('2026-12-17T08:00:00.000Z');
const DELETED_TIME = new Date('2026-12-17T09:00:00.000Z');

const ADMIN_ID = '0192f0c4-0000-7000-8000-000000000901';
const VIEWER_ID = '0192f0c4-0000-7000-8000-000000000902';
const CATEGORY_1_ID = '0192f0c4-0000-7000-8000-000000000911';
const CATEGORY_2_ID = '0192f0c4-0000-7000-8000-000000000912';
const ASSET_ACTIVE_1_ID = '0192f0c4-0000-7000-8000-000000000921';
const ASSET_ACTIVE_2_ID = '0192f0c4-0000-7000-8000-000000000922';
const ASSET_DELETED_ID = '0192f0c4-0000-7000-8000-000000000923';

const PHOTO_ACTIVE_KEY = `${'1'.repeat(64)}.jpg`;
const PHOTO_ACTIVE_2_KEY = `${'2'.repeat(64)}.jpg`;
const PHOTO_DELETED_KEY = `${'3'.repeat(64)}.png`;

const JPEG_BYTES = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
]);
const PNG_BYTES = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);
const NESTED_PHOTO_BYTES = Buffer.from('nested-demo-photo-bytes');

interface ScriptResult {
  status: number | null;
  stdout: string;
  stderr: string;
  output: string;
}

interface BackupSummaryOutput {
  backupDir: string;
  manifestPath: string;
  createdAt: string;
  rowCounts: Record<string, number>;
  database: { dumpBytes: number; dumpSha256: string };
  uploads: {
    fileCount: number;
    totalBytes: number;
    archiveBytes: number;
    archiveSha256: string;
  };
}

interface RestoreSummaryOutput {
  backupDir: string;
  database: string;
  rowCounts: Record<string, number>;
  uploads: { directory: string; fileCount: number; totalBytes: number };
  nextStep: string;
}

interface DatabaseSnapshot {
  users: Array<Record<string, unknown>>;
  categories: Array<Record<string, unknown>>;
  assets: Array<Record<string, unknown>>;
}

function runOpsScript(
  scriptPath: string,
  args: string[],
  env: NodeJS.ProcessEnv,
): ScriptResult {
  const result = spawnSync(
    process.execPath,
    [TS_NODE_BIN, scriptPath, ...args],
    {
      cwd: BACKEND_ROOT,
      env,
      encoding: 'utf8',
      timeout: 120000,
      windowsHide: true,
    },
  );
  const stdout = result.stdout ?? '';
  const stderr = result.stderr ?? '';
  return {
    status: result.status,
    stdout,
    stderr,
    output: `${stdout}\n${stderr}`,
  };
}

function getClosedPort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      const port =
        typeof address === 'object' && address !== null ? address.port : 0;
      server.close(() => resolve(port));
    });
  });
}

function snapshotDirectory(root: string): Record<string, string> {
  const files: Record<string, string> = {};
  if (!existsSync(root)) {
    return files;
  }

  const walk = (dir: string, prefix: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const absolutePath = path.join(dir, entry.name);
      const relativePath =
        prefix === '' ? entry.name : `${prefix}/${entry.name}`;
      if (entry.isDirectory()) {
        walk(absolutePath, relativePath);
      } else {
        files[relativePath] = readFileSync(absolutePath).toString('base64');
      }
    }
  };
  walk(root, '');

  return Object.fromEntries(
    Object.entries(files).sort(([left], [right]) =>
      left < right ? -1 : left > right ? 1 : 0,
    ),
  );
}

function sha256FileHex(filePath: string): string {
  return createHash('sha256').update(readFileSync(filePath)).digest('hex');
}

function toIsoOrNull(value: unknown): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  return new Date(value as string | Date).toISOString();
}

function sessionCookieFrom(
  headers: Record<string, unknown>,
): string | undefined {
  const raw = headers['set-cookie'];
  const cookies = Array.isArray(raw)
    ? (raw as string[])
    : typeof raw === 'string'
      ? [raw]
      : [];
  const session = cookies.find((cookie) => cookie.startsWith('gw_session='));
  return session?.split(';')[0];
}

describe('backup and restore operations', () => {
  let testRootDir: string;
  let uploadsDir: string;
  let backupRoot: string;
  let emptyUploadsDir: string;
  let logsDir: string;
  let backupDir: string;
  let testDatabaseUrl: string;
  let pgBin: string;
  let dataSource: DataSource;
  let preBackupSnapshot: DatabaseSnapshot;
  let preBackupUploads: Record<string, string>;
  let passwordHash: string;

  async function makeOpsEnv(
    overrides: Record<string, string | undefined> = {},
  ): Promise<NodeJS.ProcessEnv> {
    const env: NodeJS.ProcessEnv = {
      ...process.env,
      DATABASE_URL: testDatabaseUrl,
      UPLOADS_DIR: uploadsDir,
      PORT: String(await getClosedPort()),
      PG_BIN: pgBin,
      NODE_ENV: 'test',
      LOG_LEVEL: 'error',
    };

    for (const [key, value] of Object.entries(overrides)) {
      if (value === undefined) {
        delete env[key];
      } else {
        env[key] = value;
      }
    }
    return env;
  }

  function expectNoDatabaseSecrets(result: ScriptResult): void {
    const parsed = new URL(testDatabaseUrl);
    const rawPassword = parsed.password;
    const decodedPassword = decodeURIComponent(rawPassword);
    for (const secret of [rawPassword, decodedPassword]) {
      if (secret.length >= 4) {
        expect(result.stdout).not.toContain(secret);
        expect(result.stderr).not.toContain(secret);
      }
    }
  }

  async function readSnapshot(): Promise<DatabaseSnapshot> {
    const users = await dataSource.query<Array<Record<string, unknown>>>(
      'SELECT id, username, password_hash, role, status FROM "users" ORDER BY id',
    );
    const categories = await dataSource.query<Array<Record<string, unknown>>>(
      'SELECT id, name_ar, name_en, description FROM "asset_categories" ORDER BY id',
    );
    const assets = await dataSource.query<Array<Record<string, unknown>>>(
      `SELECT id, asset_number, name, category_id, status, photo_path,
              created_by_user_id, deleted_at
         FROM "assets" ORDER BY id`,
    );
    return {
      users,
      categories,
      assets: assets.map((row) => ({
        ...row,
        deleted_at: toIsoOrNull(row.deleted_at),
      })),
    };
  }

  function backupCount(): number {
    if (!existsSync(backupRoot)) {
      return 0;
    }
    return readdirSync(backupRoot).filter((name) =>
      name.startsWith('geowathiq-backup-'),
    ).length;
  }

  beforeAll(async () => {
    testDatabaseUrl = requireTestDatabaseUrl();
    await assertTestDatabaseReady(testDatabaseUrl);
    await prepareFreshMigratedDatabase(testDatabaseUrl);

    pgBin = path.dirname(findPgTool('pg_dump'));
    testRootDir = mkdtempSync(path.join(tmpdir(), 'geowathiq-ops-backup-'));
    uploadsDir = path.join(testRootDir, 'uploads');
    backupRoot = path.join(testRootDir, 'backups');
    emptyUploadsDir = path.join(testRootDir, 'empty-uploads');
    logsDir = path.join(testRootDir, 'logs');
    mkdirSync(uploadsDir, { recursive: true });
    mkdirSync(emptyUploadsDir, { recursive: true });

    passwordHash = await argon2.hash(PASSWORD, {
      type: argon2.argon2id,
      memoryCost: 4096,
      timeCost: 1,
      parallelism: 1,
    });

    dataSource = new DataSource({
      type: 'postgres',
      url: testDatabaseUrl,
      entities: [],
      migrations: [],
    });
    await dataSource.initialize();

    await dataSource.query(
      `INSERT INTO "users" (id, name, username, password_hash, role, status, created_at, updated_at)
       VALUES ($1, 'System Admin', 'admin.user', $3, 'system_admin', 'active', $4, $4),
              ($2, 'Field Viewer', 'viewer.one', $3, 'viewer', 'active', $4, $4)`,
      [ADMIN_ID, VIEWER_ID, passwordHash, SEED_TIME],
    );
    await dataSource.query(
      `INSERT INTO "asset_categories" (id, name_ar, name_en, description, created_at, updated_at)
       VALUES ($1, 'أعمدة الإنارة', 'Light poles', 'Street lighting', $3, $3),
              ($2, 'أشجار', 'Trees', NULL, $3, $3)`,
      [CATEGORY_1_ID, CATEGORY_2_ID, SEED_TIME],
    );
    await dataSource.query(
      `INSERT INTO "assets"
         (id, name, name_search, category_id, status, location, photo_path,
          notes, created_by_user_id, created_at, updated_at, deleted_at)
       VALUES
         ($1, 'Light pole one', 'light pole one', $4, 'good',
          ST_SetSRID(ST_MakePoint(46.6753, 24.7136), 4326)::geography,
          $6, 'active one', $7, $8, $8, NULL),
         ($2, 'Tree one', 'tree one', $5, 'needs_maintenance',
          ST_SetSRID(ST_MakePoint(39.1925, 21.4858), 4326)::geography,
          $9, 'active two', $7, $8, $8, NULL),
         ($3, 'Removed pole', 'removed pole', $4, 'out_of_service',
          ST_SetSRID(ST_MakePoint(50.1, 26.4333), 4326)::geography,
          $10, 'soft-deleted row', $7, $8, $8, $11)`,
      [
        ASSET_ACTIVE_1_ID,
        ASSET_ACTIVE_2_ID,
        ASSET_DELETED_ID,
        CATEGORY_1_ID,
        CATEGORY_2_ID,
        PHOTO_ACTIVE_KEY,
        ADMIN_ID,
        SEED_TIME,
        PHOTO_ACTIVE_2_KEY,
        PHOTO_DELETED_KEY,
        DELETED_TIME,
      ],
    );

    writeFileSync(path.join(uploadsDir, PHOTO_ACTIVE_KEY), JPEG_BYTES);
    writeFileSync(path.join(uploadsDir, PHOTO_ACTIVE_2_KEY), JPEG_BYTES);
    writeFileSync(path.join(uploadsDir, PHOTO_DELETED_KEY), PNG_BYTES);
    const nestedDir = path.join(uploadsDir, 'assets', ASSET_ACTIVE_1_ID);
    mkdirSync(nestedDir, { recursive: true });
    writeFileSync(
      path.join(nestedDir, '0192f0c4-0000-7000-8000-00000000a001.jpg'),
      NESTED_PHOTO_BYTES,
    );

    preBackupSnapshot = await readSnapshot();
    preBackupUploads = snapshotDirectory(uploadsDir);
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
    if (testRootDir) {
      rmSync(testRootDir, { recursive: true, force: true });
    }
  });

  it('refuses backup while the API is running', async () => {
    const listener = net.createServer();
    await new Promise<void>((resolve) => {
      listener.listen(0, '127.0.0.1', () => resolve());
    });
    try {
      const address = listener.address();
      const port =
        typeof address === 'object' && address !== null ? address.port : 0;
      const env = await makeOpsEnv({ PORT: String(port) });
      const result = runOpsScript(
        BACKUP_SCRIPT,
        ['--backup-root', backupRoot],
        env,
      );
      expect(result.status).not.toBe(0);
      expect(result.output).toMatch(/API appears to be running/);
      expectNoDatabaseSecrets(result);
      expect(backupCount()).toBe(0);
    } finally {
      await new Promise<void>((resolve) => listener.close(() => resolve()));
    }
  });

  it('creates a timestamped backup directory with dump, uploads archive, checksummed manifest, and no secrets in output', async () => {
    const env = await makeOpsEnv();
    const result = runOpsScript(
      BACKUP_SCRIPT,
      ['--backup-root', backupRoot],
      env,
    );

    expect(result.status).toBe(0);
    expect(result.stderr).toBe('');
    expectNoDatabaseSecrets(result);

    const summary = JSON.parse(result.stdout) as BackupSummaryOutput;
    backupDir = summary.backupDir;
    expect(path.basename(backupDir)).toMatch(/^geowathiq-backup-\d{8}T\d{6}Z$/);
    expect(path.dirname(backupDir)).toBe(path.resolve(backupRoot));
    expect(readdirSync(backupDir).sort()).toEqual([
      'database.dump',
      'manifest.json',
      'uploads.tar.gz',
    ]);
    expect(
      readdirSync(backupRoot).filter((name) => name.includes('.partial')),
    ).toEqual([]);

    const manifest = JSON.parse(
      readFileSync(path.join(backupDir, 'manifest.json'), 'utf8'),
    ) as {
      formatVersion: number;
      createdAt: string;
      database: {
        name: string;
        dumpFile: string;
        dumpBytes: number;
        dumpSha256: string;
        rowCounts: Record<string, number>;
        toolVersions: Record<string, string>;
      };
      uploads: {
        archiveFile: string;
        archiveBytes: number;
        archiveSha256: string;
        fileCount: number;
        totalBytes: number;
      };
    };

    expect(manifest.formatVersion).toBe(1);
    expect(manifest.createdAt).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,
    );
    expect(manifest.database.name).toBe(
      new URL(testDatabaseUrl).pathname.slice(1),
    );
    expect(manifest.database.dumpFile).toBe('database.dump');
    expect(manifest.database.dumpBytes).toBe(
      readFileSync(path.join(backupDir, 'database.dump')).length,
    );
    expect(manifest.database.dumpBytes).toBeGreaterThan(0);
    expect(manifest.database.dumpSha256).toBe(
      sha256FileHex(path.join(backupDir, 'database.dump')),
    );
    expect(manifest.database.rowCounts).toEqual({
      users: 2,
      asset_categories: 2,
      assets: 3,
      assetsActive: 2,
      assetsSoftDeleted: 1,
    });
    expect(manifest.database.toolVersions.pgDump).toMatch(/pg_dump/i);
    expect(manifest.database.toolVersions.pgRestore).toMatch(/pg_restore/i);
    expect(manifest.database.toolVersions.psql).toMatch(/psql/i);
    expect(manifest.database.toolVersions.node).toBe(process.version);

    expect(manifest.uploads.archiveFile).toBe('uploads.tar.gz');
    expect(manifest.uploads.archiveBytes).toBe(
      readFileSync(path.join(backupDir, 'uploads.tar.gz')).length,
    );
    expect(manifest.uploads.archiveSha256).toBe(
      sha256FileHex(path.join(backupDir, 'uploads.tar.gz')),
    );
    expect(manifest.uploads.fileCount).toBe(4);
    expect(manifest.uploads.totalBytes).toBe(
      JPEG_BYTES.length * 2 + PNG_BYTES.length + NESTED_PHOTO_BYTES.length,
    );

    expect(summary.backupDir).toBe(backupDir);
    expect(summary.rowCounts).toEqual(manifest.database.rowCounts);
    expect(summary.database).toEqual({
      dumpBytes: manifest.database.dumpBytes,
      dumpSha256: manifest.database.dumpSha256,
    });
    expect(backupCount()).toBe(1);
  });

  it('fails non-zero on missing variables, bad credentials, and unsafe backup roots without creating a backup or leaking secrets', async () => {
    const missingDatabaseEnv = await makeOpsEnv({ DATABASE_URL: undefined });
    const missingDatabase = runOpsScript(
      BACKUP_SCRIPT,
      ['--backup-root', backupRoot],
      missingDatabaseEnv,
    );
    expect(missingDatabase.status).not.toBe(0);
    expect(missingDatabase.output).toContain('DATABASE_URL is required');
    expectNoDatabaseSecrets(missingDatabase);

    const missingUploadsEnv = await makeOpsEnv({ UPLOADS_DIR: undefined });
    const missingUploads = runOpsScript(
      BACKUP_SCRIPT,
      ['--backup-root', backupRoot],
      missingUploadsEnv,
    );
    expect(missingUploads.status).not.toBe(0);
    expect(missingUploads.output).toContain('UPLOADS_DIR is required');
    expectNoDatabaseSecrets(missingUploads);

    const badSecret = 'WrongPortSecretPassw0rd!';
    const unreachableUrl = new URL(testDatabaseUrl);
    unreachableUrl.password = badSecret;
    unreachableUrl.port = '1';
    const unreachableEnv = await makeOpsEnv({
      DATABASE_URL: unreachableUrl.toString(),
    });
    const unreachable = runOpsScript(
      BACKUP_SCRIPT,
      ['--backup-root', backupRoot],
      unreachableEnv,
    );
    expect(unreachable.status).not.toBe(0);
    expect(unreachable.output).not.toContain(badSecret);
    expect(unreachable.output).not.toContain(encodeURIComponent(badSecret));

    const unsafeBackupRoot = path.join(uploadsDir, 'backups-inside');
    const unsafeEnv = await makeOpsEnv();
    const unsafe = runOpsScript(
      BACKUP_SCRIPT,
      ['--backup-root', unsafeBackupRoot],
      unsafeEnv,
    );
    expect(unsafe.status).not.toBe(0);
    expect(unsafe.output).toMatch(/outside UPLOADS_DIR/);
    expect(existsSync(unsafeBackupRoot)).toBe(false);
    expect(snapshotDirectory(uploadsDir)).toEqual(preBackupUploads);
    expectNoDatabaseSecrets(unsafe);

    expect(backupCount()).toBe(1);
  });

  it('rejects archive entries that escape the extraction directory', () => {
    expect(() =>
      resolveArchiveEntryPath('/tmp/uploads-destination', '../escape.jpg'),
    ).toThrow(/unsafe file path/);
    expect(() =>
      resolveArchiveEntryPath('/tmp/uploads-destination', '/abs/escape.jpg'),
    ).toThrow(/unsafe file path/);
    expect(() =>
      resolveArchiveEntryPath('/tmp/uploads-destination', 'a/../../escape.jpg'),
    ).toThrow(/unsafe file path/);
    expect(() =>
      resolveArchiveEntryPath('/tmp/uploads-destination', 'a\\..\\escape.jpg'),
    ).toThrow(/unsafe file path/);
    expect(
      resolveArchiveEntryPath('/tmp/uploads-destination', 'assets/a/b.jpg'),
    ).toBe(path.resolve('/tmp/uploads-destination', 'assets/a/b.jpg'));
  });

  it('refuses restore on checksum mismatch, missing variables, or unsafe paths without touching existing data or the backup', async () => {
    const backupFilesBefore = snapshotDirectory(backupDir);

    const tamperedBackupDir = path.join(testRootDir, 'tampered-backup');
    cpSync(backupDir, tamperedBackupDir, { recursive: true });
    const tamperedArchive = path.join(tamperedBackupDir, 'uploads.tar.gz');
    const archiveBytes = readFileSync(tamperedArchive);
    archiveBytes[archiveBytes.length - 1] ^= 0xff;
    writeFileSync(tamperedArchive, archiveBytes);

    const tamperedEnv = await makeOpsEnv();
    const tampered = runOpsScript(
      RESTORE_SCRIPT,
      ['--backup', tamperedBackupDir],
      tamperedEnv,
    );
    expect(tampered.status).not.toBe(0);
    expect(tampered.output).toMatch(/Checksum mismatch for uploads\.tar\.gz/);
    expectNoDatabaseSecrets(tampered);
    expect(await readSnapshot()).toEqual(preBackupSnapshot);
    expect(snapshotDirectory(uploadsDir)).toEqual(preBackupUploads);
    expect(snapshotDirectory(backupDir)).toEqual(backupFilesBefore);

    const missingEnv = await makeOpsEnv({ UPLOADS_DIR: undefined });
    const missing = runOpsScript(
      RESTORE_SCRIPT,
      ['--backup', backupDir],
      missingEnv,
    );
    expect(missing.status).not.toBe(0);
    expect(missing.output).toContain('UPLOADS_DIR is required');
    expect(await readSnapshot()).toEqual(preBackupSnapshot);
    expect(snapshotDirectory(uploadsDir)).toEqual(preBackupUploads);

    const missingDatabaseEnv = await makeOpsEnv({ DATABASE_URL: undefined });
    const missingDatabase = runOpsScript(
      RESTORE_SCRIPT,
      ['--backup', backupDir],
      missingDatabaseEnv,
    );
    expect(missingDatabase.status).not.toBe(0);
    expect(missingDatabase.output).toContain('DATABASE_URL is required');

    const unsafeEnv = await makeOpsEnv({ UPLOADS_DIR: backupRoot });
    const unsafe = runOpsScript(
      RESTORE_SCRIPT,
      ['--backup', backupDir],
      unsafeEnv,
    );
    expect(unsafe.status).not.toBe(0);
    expect(unsafe.output).toMatch(/outside the backup directory/);
    const expectedBackupRoot = Object.fromEntries(
      Object.entries(backupFilesBefore).map(([relativePath, content]) => [
        `${path.basename(backupDir)}/${relativePath}`,
        content,
      ]),
    );
    expect(snapshotDirectory(backupRoot)).toEqual(expectedBackupRoot);
    expect(snapshotDirectory(backupDir)).toEqual(backupFilesBefore);
    expect(readdirSync(backupRoot)).toEqual([path.basename(backupDir)]);
    expect(await readSnapshot()).toEqual(preBackupSnapshot);
    expect(snapshotDirectory(uploadsDir)).toEqual(preBackupUploads);

    const nonEmptyUploadsEnv = await makeOpsEnv();
    const nonEmptyUploads = runOpsScript(
      RESTORE_SCRIPT,
      ['--backup', backupDir],
      nonEmptyUploadsEnv,
    );
    expect(nonEmptyUploads.status).not.toBe(0);
    expect(nonEmptyUploads.output).toMatch(/empty directory before restore/);
    expect(await readSnapshot()).toEqual(preBackupSnapshot);
    expect(snapshotDirectory(uploadsDir)).toEqual(preBackupUploads);

    const cleanUploadsEnv = await makeOpsEnv({ UPLOADS_DIR: emptyUploadsDir });
    const nonCleanDb = runOpsScript(
      RESTORE_SCRIPT,
      ['--backup', backupDir],
      cleanUploadsEnv,
    );
    expect(nonCleanDb.status).not.toBe(0);
    expect(nonCleanDb.output).toMatch(/Target database is not clean/);
    expect(await readSnapshot()).toEqual(preBackupSnapshot);
    expect(readdirSync(emptyUploadsDir)).toEqual([]);
    expect(snapshotDirectory(backupDir)).toEqual(backupFilesBefore);
  });

  it('restores active and soft-deleted rows, hashed accounts, categories, and all photos after a destructive change', async () => {
    await dataSource.query(
      `DROP TABLE IF EXISTS "assistant_messages", "assistant_pending_actions",
         "assistant_memories", "assistant_conversations", "assets",
         "asset_categories", "users", "migrations" CASCADE`,
    );
    await dataSource.query(
      'DROP SEQUENCE IF EXISTS "asset_number_seq" CASCADE',
    );
    await dataSource.query(
      `DROP TYPE IF EXISTS "assistant_pending_action_status", "assistant_action_type",
         "assistant_message_kind", "asset_status", "account_status", "user_role" CASCADE`,
    );
    rmSync(uploadsDir, { recursive: true, force: true });
    mkdirSync(uploadsDir, { recursive: true });
    writeFileSync(path.join(testRootDir, 'outside-sentinel.txt'), 'keep');

    expect(snapshotDirectory(uploadsDir)).toEqual({});
    const remainingTables = await dataSource.query<Array<{ count: string }>>(
      `SELECT count(*)::text AS count
         FROM information_schema.tables
        WHERE table_schema = 'public'
          AND table_name IN ('assistant_messages', 'assistant_pending_actions',
            'assistant_memories', 'assistant_conversations', 'assets',
            'asset_categories', 'users', 'migrations')`,
    );
    expect(remainingTables[0]?.count).toBe('0');

    const backupFilesBefore = snapshotDirectory(backupDir);
    const env = await makeOpsEnv();
    const result = runOpsScript(RESTORE_SCRIPT, ['--backup', backupDir], env);

    expect(result.stderr).toBe('');
    expect(result.status).toBe(0);
    expectNoDatabaseSecrets(result);
    const summary = JSON.parse(result.stdout) as RestoreSummaryOutput;
    expect(summary.backupDir).toBe(path.resolve(backupDir));
    expect(summary.database).toBe(new URL(testDatabaseUrl).pathname.slice(1));
    expect(summary.rowCounts).toEqual({
      users: 2,
      asset_categories: 2,
      assets: 3,
      assetsActive: 2,
      assetsSoftDeleted: 1,
    });
    expect(summary.uploads.fileCount).toBe(4);
    expect(summary.uploads.directory).toBe(path.resolve(uploadsDir));
    expect(summary.nextStep).toMatch(/Start the API/);

    expect(snapshotDirectory(backupDir)).toEqual(backupFilesBefore);
    expect(
      readdirSync(testRootDir).filter((name) => name.startsWith('.geowathiq-')),
    ).toEqual([]);
    expect(existsSync(path.join(testRootDir, 'outside-sentinel.txt'))).toBe(
      true,
    );

    expect(await readSnapshot()).toEqual(preBackupSnapshot);
    const restoredUsers = await dataSource.query<
      Array<{ username: string; password_hash: string }>
    >('SELECT username, password_hash FROM "users" ORDER BY username');
    expect(restoredUsers.map((user) => user.password_hash)).toEqual([
      passwordHash,
      passwordHash,
    ]);
    const restoredDeleted = await dataSource.query<
      Array<{ deleted_at: unknown }>
    >('SELECT deleted_at FROM "assets" WHERE id = $1', [ASSET_DELETED_ID]);
    expect(restoredDeleted).toHaveLength(1);
    expect(toIsoOrNull(restoredDeleted[0]?.deleted_at)).toBe(
      DELETED_TIME.toISOString(),
    );

    expect(snapshotDirectory(uploadsDir)).toEqual(preBackupUploads);

    const extensions = await dataSource.query<Array<{ extname: string }>>(
      `SELECT extname FROM pg_extension
        WHERE extname IN ('postgis', 'pg_trgm') ORDER BY extname`,
    );
    expect(extensions.map((row) => row.extname)).toEqual([
      'pg_trgm',
      'postgis',
    ]);
    const functions = await dataSource.query<
      Array<{ postgis_version: string; similarity: number }>
    >(
      `SELECT postgis_version() AS postgis_version,
              similarity('asset', 'asset') AS similarity`,
    );
    expect(functions[0]?.postgis_version).toMatch(/^\d+\.\d+/);
    expect(Number(functions[0]?.similarity)).toBe(1);

    const migrations = await dataSource.query<Array<{ name: string }>>(
      'SELECT name FROM "migrations" ORDER BY id',
    );
    expect(migrations.map(({ name }) => name)).toEqual(
      expect.arrayContaining([
        'InitialSchema1797498845268',
        'AssistantSchema1798135233217',
      ]),
    );
    const assistantTables = await dataSource.query<
      Array<{ table_name: string }>
    >(
      `SELECT table_name FROM information_schema.tables
       WHERE table_schema = 'public' AND table_name IN (
         'assistant_messages', 'assistant_pending_actions',
         'assistant_memories', 'assistant_conversations')`,
    );
    expect(assistantTables).toHaveLength(4);

    await expect(
      dataSource.query('DELETE FROM "asset_categories" WHERE id = $1', [
        CATEGORY_1_ID,
      ]),
    ).rejects.toMatchObject({ code: '23001' });
    const categoryCount = await dataSource.query<Array<{ count: string }>>(
      'SELECT count(*)::text AS count FROM "asset_categories"',
    );
    expect(categoryCount[0]?.count).toBe('2');
  });

  it('serves restored photos only to authenticated requests after restarting the API', async () => {
    jest.replaceProperty(process, 'env', {
      ...process.env,
      DATABASE_URL: testDatabaseUrl,
      UPLOADS_DIR: uploadsDir,
      LOG_DIR: logsDir,
      LOG_LEVEL: 'error',
      ALLOWED_ORIGINS: ORIGIN,
    });

    let app: INestApplication | undefined;
    try {
      const moduleFixture = await Test.createTestingModule({
        imports: [AppModule],
      }).compile();
      app = moduleFixture.createNestApplication();
      configureApp(app);
      await app.init();

      const server = app.getHttpServer() as App;
      const storage = app.get<StorageService>(STORAGE_SERVICE);
      const openPhoto = jest.spyOn(storage, 'openPhoto');

      await request(server)
        .get(`/api/v1/photos/${PHOTO_ACTIVE_KEY}`)
        .expect(401);

      const signInResponse = await request(server)
        .post('/api/v1/auth/sign-in')
        .set('Origin', ORIGIN)
        .send({ username: 'admin.user', password: PASSWORD })
        .expect(200);
      const cookie = sessionCookieFrom(signInResponse.headers);
      expect(cookie).toBeDefined();

      const activePhoto = await request(server)
        .get(`/api/v1/photos/${PHOTO_ACTIVE_KEY}`)
        .set('Cookie', cookie ?? '')
        .expect(200);
      expect(activePhoto.headers['content-type']).toBe('image/jpeg');
      expect((activePhoto.body as Buffer).equals(JPEG_BYTES)).toBe(true);

      const deletedPhoto = await request(server)
        .get(`/api/v1/photos/${PHOTO_DELETED_KEY}`)
        .set('Cookie', cookie ?? '')
        .expect(200);
      expect(deletedPhoto.headers['content-type']).toBe('image/png');
      expect((deletedPhoto.body as Buffer).equals(PNG_BYTES)).toBe(true);

      // Receiving Content-Length bytes can precede the file descriptor closing.
      expect(openPhoto).toHaveBeenCalledTimes(2);
      for (const result of openPhoto.mock.results) {
        if (result.type !== 'return') throw new Error('Photo open failed');
        const { stream } = await result.value;
        await finished(stream, { cleanup: true });
        expect(stream.closed).toBe(true);
      }

      const activeAsset = await request(server)
        .get(`/api/v1/assets/${ASSET_ACTIVE_1_ID}`)
        .set('Cookie', cookie ?? '')
        .expect(200);
      expect(activeAsset.body).toMatchObject({
        id: ASSET_ACTIVE_1_ID,
        name: 'Light pole one',
        category: { id: CATEGORY_1_ID, nameEn: 'Light poles' },
      });

      await request(server)
        .get(`/api/v1/assets/${ASSET_DELETED_ID}`)
        .set('Cookie', cookie ?? '')
        .expect(404);
    } finally {
      jest.restoreAllMocks();
      await app?.close();
    }
  });
});
