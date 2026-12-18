import { randomBytes } from 'node:crypto';
import { lstat, mkdir, rename, rm } from 'node:fs/promises';
import path from 'node:path';
import { createUploadsArchive } from './archive';
import {
  assertApiStopped,
  assertExistingRealDirectory,
  assertNotFilesystemRoot,
  assertOutsideDirectory,
  canonicalizePath,
  OpsError,
  buildPgEnv,
  findPgTool,
  parseDatabaseConfig,
  readRowCounts,
  regularFileBytes,
  resolveDirectorySetting,
  runCli,
  runTool,
  sha256File,
  toolVersion,
  type RowCounts,
} from './common';
import {
  DATABASE_DUMP_FILE,
  MANIFEST_FILE_NAME,
  UPLOADS_ARCHIVE_FILE,
  writeManifest,
  type BackupManifest,
  type ToolVersions,
} from './manifest';

export interface BackupSummary {
  backupDir: string;
  manifestPath: string;
  createdAt: string;
  rowCounts: RowCounts;
  database: { dumpBytes: number; dumpSha256: string };
  uploads: {
    fileCount: number;
    totalBytes: number;
    archiveBytes: number;
    archiveSha256: string;
  };
  toolVersions: ToolVersions;
}

export interface BackupOptions {
  backupRoot?: string;
  now?: Date;
}

function timestampLabel(date: Date): string {
  return date
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');
}

function parseBackupArgs(argv: string[]): {
  backupRoot?: string;
  help: boolean;
} {
  let backupRoot: string | undefined;

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === '--help' || argument === '-h') {
      return { backupRoot, help: true };
    }
    if (argument === '--backup-root') {
      const value = argv[index + 1];
      if (
        value === undefined ||
        value.trim() === '' ||
        value.startsWith('--')
      ) {
        throw new OpsError('--backup-root requires a directory value');
      }
      backupRoot = value;
      index += 1;
      continue;
    }
    if (argument.startsWith('--backup-root=')) {
      const value = argument.slice('--backup-root='.length);
      if (value.trim() === '') {
        throw new OpsError('--backup-root requires a directory value');
      }
      backupRoot = value;
      continue;
    }
    throw new OpsError(`Unknown argument: ${argument}`);
  }

  return { backupRoot, help: false };
}

/**
 * Performs one maintenance-window backup: checks the API is stopped, dumps
 * PostgreSQL in custom format, archives uploads, hashes both artifacts, writes
 * the manifest, and finally moves the staged directory into its timestamped
 * name. Any failure removes the staged directory and leaves no manifest.
 */
export async function runBackup(
  env: NodeJS.ProcessEnv = process.env,
  options: BackupOptions = {},
): Promise<BackupSummary> {
  const dbConfig = parseDatabaseConfig(env);
  const uploadsDirSetting = resolveDirectorySetting(env, 'UPLOADS_DIR');
  const realUploadsDir = await assertExistingRealDirectory(
    uploadsDirSetting,
    'UPLOADS_DIR',
  );

  await assertApiStopped(env);

  const pgDumpPath = findPgTool('pg_dump', env);
  const pgRestorePath = findPgTool('pg_restore', env);
  const psqlPath = findPgTool('psql', env);
  const toolVersions: ToolVersions = {
    pgDump: toolVersion(pgDumpPath, env),
    pgRestore: toolVersion(pgRestorePath, env),
    psql: toolVersion(psqlPath, env),
    node: process.version,
  };

  const rowCounts = readRowCounts(dbConfig, env);

  const backupRootInput =
    options.backupRoot ??
    (env.BACKUP_ROOT !== undefined && env.BACKUP_ROOT.trim() !== ''
      ? env.BACKUP_ROOT.trim()
      : './backups');
  const backupRoot = path.resolve(backupRootInput);
  assertNotFilesystemRoot(backupRoot, 'Backup root');

  const now = options.now ?? new Date();
  const folderName = `geowathiq-backup-${timestampLabel(now)}`;
  const finalDir = path.join(backupRoot, folderName);

  const canonicalBackupRoot = canonicalizePath(backupRoot);
  assertOutsideDirectory(
    realUploadsDir,
    canonicalBackupRoot,
    'Backup root must be outside UPLOADS_DIR',
  );
  assertOutsideDirectory(
    realUploadsDir,
    path.join(canonicalBackupRoot, folderName),
    'Backup directory must be outside UPLOADS_DIR',
  );

  if (await pathExists(finalDir)) {
    throw new OpsError(
      'Backup directory already exists; refusing to overwrite',
    );
  }

  await mkdir(backupRoot, { recursive: true, mode: 0o700 });
  const realBackupRoot = await assertExistingRealDirectory(
    backupRoot,
    'Backup root',
  );
  assertOutsideDirectory(
    realUploadsDir,
    realBackupRoot,
    'Backup root must be outside UPLOADS_DIR',
  );
  assertOutsideDirectory(
    realUploadsDir,
    finalDir,
    'Backup directory must be outside UPLOADS_DIR',
  );

  if (await pathExists(finalDir)) {
    throw new OpsError(
      'Backup directory already exists; refusing to overwrite',
    );
  }

  const partialDir = path.join(
    realBackupRoot,
    `.geowathiq-backup-${timestampLabel(now)}-${String(process.pid)}-${randomBytes(4).toString('hex')}.partial`,
  );
  await mkdir(partialDir, { mode: 0o700 });

  let completed = false;
  try {
    const realPartialDir = await assertExistingRealDirectory(
      partialDir,
      'Backup staging directory',
    );
    assertOutsideDirectory(
      realUploadsDir,
      realPartialDir,
      'Backup directory must be outside UPLOADS_DIR',
    );

    const dumpPath = path.join(realPartialDir, DATABASE_DUMP_FILE);
    runTool(
      'pg_dump',
      pgDumpPath,
      [
        '--format=custom',
        '--no-owner',
        '--no-privileges',
        '--no-comments',
        // PostGIS owns and seeds spatial_ref_sys; restoring its rows into an
        // existing extension fails for non-owner roles and is unnecessary.
        '--exclude-table-data=public.spatial_ref_sys',
        '--no-password',
        '--file',
        dumpPath,
      ],
      { env: buildPgEnv(dbConfig, env) },
    );

    const dumpBytes = await regularFileBytes(dumpPath, DATABASE_DUMP_FILE);
    if (dumpBytes === 0) {
      throw new OpsError('Database dump is empty');
    }
    const dumpSha256 = await sha256File(dumpPath);

    const archivePath = path.join(realPartialDir, UPLOADS_ARCHIVE_FILE);
    const uploadsStats = await createUploadsArchive(
      realUploadsDir,
      archivePath,
    );
    const archiveBytes = await regularFileBytes(
      archivePath,
      UPLOADS_ARCHIVE_FILE,
    );
    const archiveSha256 = await sha256File(archivePath);

    const manifest: BackupManifest = {
      formatVersion: 1,
      createdAt: now.toISOString(),
      database: {
        name: dbConfig.database,
        dumpFile: DATABASE_DUMP_FILE,
        dumpBytes,
        dumpSha256,
        rowCounts,
        toolVersions,
      },
      uploads: {
        archiveFile: UPLOADS_ARCHIVE_FILE,
        archiveBytes,
        archiveSha256,
        fileCount: uploadsStats.fileCount,
        totalBytes: uploadsStats.totalBytes,
      },
    };

    await writeManifest(realPartialDir, manifest);
    await rename(realPartialDir, finalDir);
    completed = true;

    return {
      backupDir: finalDir,
      manifestPath: path.join(finalDir, MANIFEST_FILE_NAME),
      createdAt: manifest.createdAt,
      rowCounts,
      database: { dumpBytes, dumpSha256 },
      uploads: {
        fileCount: uploadsStats.fileCount,
        totalBytes: uploadsStats.totalBytes,
        archiveBytes,
        archiveSha256,
      },
      toolVersions,
    };
  } finally {
    if (!completed) {
      await rm(partialDir, { recursive: true, force: true }).catch(
        () => undefined,
      );
    }
  }
}

async function pathExists(targetPath: string): Promise<boolean> {
  try {
    await lstat(targetPath);
    return true;
  } catch {
    return false;
  }
}

async function main(): Promise<void> {
  const parsed = parseBackupArgs(process.argv.slice(2));
  if (parsed.help) {
    process.stdout.write(
      [
        'Usage: backup.ts [--backup-root <directory>]',
        '',
        'Requires DATABASE_URL and UPLOADS_DIR; optional BACKUP_ROOT (default ./backups).',
        'The API must be stopped; PORT (default 3000) is checked before backup.',
        '',
      ].join('\n'),
    );
    return;
  }

  const summary = await runBackup(process.env, {
    backupRoot: parsed.backupRoot,
  });
  process.stdout.write(`${JSON.stringify(summary)}\n`);
}

if (require.main === module) {
  runCli(main);
}
