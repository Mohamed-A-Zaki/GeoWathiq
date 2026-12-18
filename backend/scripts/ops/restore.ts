import { randomBytes } from 'node:crypto';
import { lstat, mkdir, readdir, rename, rmdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { extractUploadsArchive } from './archive';
import {
  assertApiStopped,
  assertExistingRealDirectory,
  buildPgEnv,
  canonicalizePath,
  findPgTool,
  isPathInside,
  isTargetDatabaseClean,
  OpsError,
  parseDatabaseConfig,
  readRowCounts,
  resolveDirectorySetting,
  runCli,
  runTool,
  type RowCounts,
} from './common';
import { readAndVerifyBackup } from './manifest';

export interface RestoreSummary {
  restoredAt: string;
  backupDir: string;
  database: string;
  rowCounts: RowCounts;
  uploads: { directory: string; fileCount: number; totalBytes: number };
  nextStep: string;
}

export interface RestoreOptions {
  backupDir: string;
  now?: Date;
}

function parseRestoreArgs(argv: string[]): {
  backupDir?: string;
  help: boolean;
} {
  let backupDir: string | undefined;

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === '--help' || argument === '-h') {
      return { backupDir, help: true };
    }
    if (argument === '--backup') {
      const value = argv[index + 1];
      if (
        value === undefined ||
        value.trim() === '' ||
        value.startsWith('--')
      ) {
        throw new OpsError('--backup requires a backup directory value');
      }
      backupDir = value;
      index += 1;
      continue;
    }
    if (argument.startsWith('--backup=')) {
      const value = argument.slice('--backup='.length);
      if (value.trim() === '') {
        throw new OpsError('--backup requires a backup directory value');
      }
      backupDir = value;
      continue;
    }
    if (!argument.startsWith('-') && backupDir === undefined) {
      backupDir = argument;
      continue;
    }
    throw new OpsError(`Unknown argument: ${argument}`);
  }

  return { backupDir, help: false };
}

function sameRowCounts(left: RowCounts, right: RowCounts): boolean {
  return (
    left.users === right.users &&
    left.asset_categories === right.asset_categories &&
    left.assets === right.assets &&
    left.assetsActive === right.assetsActive &&
    left.assetsSoftDeleted === right.assetsSoftDeleted
  );
}

async function pathExists(targetPath: string): Promise<boolean> {
  try {
    await lstat(targetPath);
    return true;
  } catch {
    return false;
  }
}

/**
 * Restores one verified backup into a clean target database and an empty
 * uploads directory: prerequisites and checksums are verified read-only,
 * uploads are extracted to sibling staging, PostgreSQL is restored in a single
 * transaction, counts are compared with the manifest, and only then is the
 * staged uploads directory moved into place. The backup directory is never
 * modified or deleted.
 */
export async function runRestore(
  env: NodeJS.ProcessEnv = process.env,
  options: RestoreOptions,
): Promise<RestoreSummary> {
  const dbConfig = parseDatabaseConfig(env);
  const uploadsDir = resolveDirectorySetting(env, 'UPLOADS_DIR');
  const canonicalUploadsDir = canonicalizePath(uploadsDir);

  const backupDir = path.resolve(options.backupDir);
  const realBackupDir = await assertExistingRealDirectory(
    backupDir,
    'Backup directory',
  );

  if (
    isPathInside(realBackupDir, canonicalUploadsDir) ||
    isPathInside(canonicalUploadsDir, realBackupDir)
  ) {
    throw new OpsError(
      'UPLOADS_DIR must be outside the backup directory and must not contain it',
    );
  }

  const verified = await readAndVerifyBackup(backupDir);
  const { manifest } = verified;

  let uploadsExists = false;
  let realUploadsDir: string | null = null;
  try {
    const uploadsStats = await lstat(uploadsDir);
    if (uploadsStats.isSymbolicLink() || !uploadsStats.isDirectory()) {
      throw new OpsError('UPLOADS_DIR must be a real directory');
    }
    const entries = await readdir(uploadsDir);
    if (entries.length > 0) {
      throw new OpsError(
        'UPLOADS_DIR must be an empty directory before restore',
      );
    }
    uploadsExists = true;
    realUploadsDir = await assertExistingRealDirectory(
      uploadsDir,
      'UPLOADS_DIR',
    );
  } catch (error) {
    if (error instanceof OpsError) {
      throw error;
    }
    const code =
      error !== null && typeof error === 'object'
        ? (error as NodeJS.ErrnoException).code
        : undefined;
    if (code !== 'ENOENT') {
      throw error;
    }
  }

  if (
    realUploadsDir !== null &&
    (isPathInside(realBackupDir, realUploadsDir) ||
      isPathInside(realUploadsDir, realBackupDir))
  ) {
    throw new OpsError(
      'UPLOADS_DIR must be outside the backup directory and must not contain it',
    );
  }

  const parentSetting = path.dirname(uploadsDir);
  if (parentSetting === uploadsDir) {
    throw new OpsError('UPLOADS_DIR must not be the filesystem root');
  }
  const realParentDir = await assertExistingRealDirectory(
    parentSetting,
    'Parent directory of UPLOADS_DIR',
  );

  await assertApiStopped(env);

  const pgRestorePath = findPgTool('pg_restore', env);
  findPgTool('psql', env);

  if (!isTargetDatabaseClean(dbConfig, env)) {
    throw new OpsError(
      'Target database is not clean; restore requires an empty database with no application tables, sequences, or types',
    );
  }

  const stagingPath = path.join(
    realParentDir,
    `.geowathiq-uploads-restore-${String(process.pid)}-${randomBytes(5).toString('hex')}.staging`,
  );
  let stagingCreated = false;
  let stagingMoved = false;

  try {
    await mkdir(stagingPath, { mode: 0o700 });
    stagingCreated = true;
    const realStagingPath = await assertExistingRealDirectory(
      stagingPath,
      'Restore staging directory',
    );
    if (
      isPathInside(realBackupDir, realStagingPath) ||
      isPathInside(realStagingPath, realBackupDir)
    ) {
      throw new OpsError(
        'Restore staging directory must be outside the backup directory',
      );
    }

    const extracted = await extractUploadsArchive(
      verified.archivePath,
      realStagingPath,
      realParentDir,
    );
    if (
      extracted.fileCount !== manifest.uploads.fileCount ||
      extracted.totalBytes !== manifest.uploads.totalBytes
    ) {
      throw new OpsError(
        'Uploads archive contents do not match the backup manifest',
      );
    }

    runTool(
      'pg_restore',
      pgRestorePath,
      [
        '--no-owner',
        '--no-privileges',
        '--no-password',
        '--single-transaction',
        '--exit-on-error',
        '--dbname',
        dbConfig.database,
        verified.dumpPath,
      ],
      { env: buildPgEnv(dbConfig, env) },
    );

    const restoredCounts = readRowCounts(dbConfig, env);
    if (!sameRowCounts(restoredCounts, manifest.database.rowCounts)) {
      throw new OpsError(
        'Restored row counts do not match the backup manifest',
      );
    }

    if (uploadsExists) {
      const currentStats = await lstat(uploadsDir);
      if (currentStats.isSymbolicLink() || !currentStats.isDirectory()) {
        throw new OpsError('UPLOADS_DIR changed during restore');
      }
      if ((await readdir(uploadsDir)).length > 0) {
        throw new OpsError(
          'UPLOADS_DIR is no longer empty; refusing to overwrite it',
        );
      }
      await rmdir(uploadsDir);
    }

    try {
      await rename(stagingPath, uploadsDir);
    } catch (error) {
      if (uploadsExists && !(await pathExists(uploadsDir))) {
        await mkdir(uploadsDir, { recursive: true, mode: 0o700 }).catch(
          () => undefined,
        );
      }
      throw error;
    }
    stagingMoved = true;

    return {
      restoredAt: (options.now ?? new Date()).toISOString(),
      backupDir: verified.backupDir,
      database: dbConfig.database,
      rowCounts: restoredCounts,
      uploads: {
        directory: uploadsDir,
        fileCount: extracted.fileCount,
        totalBytes: extracted.totalBytes,
      },
      nextStep:
        'Start the API and verify sign-in, categories/assets, and an authenticated /api/v1/photos/:key request.',
    };
  } finally {
    if (stagingCreated && !stagingMoved) {
      await rm(stagingPath, { recursive: true, force: true }).catch(
        () => undefined,
      );
    }
  }
}

async function main(): Promise<void> {
  const parsed = parseRestoreArgs(process.argv.slice(2));
  if (parsed.help) {
    process.stdout.write(
      [
        'Usage: restore.ts --backup <backup-directory>',
        '',
        'Requires DATABASE_URL (clean target database) and UPLOADS_DIR (empty target).',
        'The API must be stopped; PORT (default 3000) is checked before restore.',
        '',
      ].join('\n'),
    );
    return;
  }

  if (parsed.backupDir === undefined) {
    throw new OpsError('--backup <backup-directory> is required');
  }

  const summary = await runRestore(process.env, {
    backupDir: parsed.backupDir,
  });
  process.stdout.write(`${JSON.stringify(summary)}\n`);
}

if (require.main === module) {
  runCli(main);
}
