import { lstat, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import {
  isPathInside,
  OpsError,
  regularFileBytes,
  sha256File,
  type RowCounts,
} from './common';

export const MANIFEST_FILE_NAME = 'manifest.json';
export const DATABASE_DUMP_FILE = 'database.dump';
export const UPLOADS_ARCHIVE_FILE = 'uploads.tar.gz';

export interface ToolVersions {
  pgDump: string;
  pgRestore: string;
  psql: string;
  node: string;
}

export interface BackupManifest {
  formatVersion: 1;
  createdAt: string;
  database: {
    name: string;
    dumpFile: typeof DATABASE_DUMP_FILE;
    dumpBytes: number;
    dumpSha256: string;
    rowCounts: RowCounts;
    toolVersions: ToolVersions;
  };
  uploads: {
    archiveFile: typeof UPLOADS_ARCHIVE_FILE;
    archiveBytes: number;
    archiveSha256: string;
    fileCount: number;
    totalBytes: number;
  };
}

export interface VerifiedBackup {
  backupDir: string;
  manifest: BackupManifest;
  dumpPath: string;
  archivePath: string;
}

const SHA256_PATTERN = /^[0-9a-f]{64}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

function isSha256(value: unknown): value is string {
  return typeof value === 'string' && SHA256_PATTERN.test(value);
}

function validateRowCounts(value: unknown): RowCounts {
  if (!isRecord(value)) {
    throw new OpsError('Backup manifest rowCounts is invalid');
  }

  const keys: Array<keyof RowCounts> = [
    'users',
    'asset_categories',
    'assets',
    'assetsActive',
    'assetsSoftDeleted',
  ];
  const counts = {} as RowCounts;
  for (const key of keys) {
    if (!isNonNegativeInteger(value[key])) {
      throw new OpsError(`Backup manifest rowCounts.${key} is invalid`);
    }
    counts[key] = value[key];
  }

  if (counts.assets !== counts.assetsActive + counts.assetsSoftDeleted) {
    throw new OpsError('Backup manifest rowCounts is inconsistent');
  }

  return counts;
}

function validateToolVersions(value: unknown): ToolVersions {
  if (!isRecord(value)) {
    throw new OpsError('Backup manifest toolVersions is invalid');
  }

  const keys: Array<keyof ToolVersions> = [
    'pgDump',
    'pgRestore',
    'psql',
    'node',
  ];
  const versions = {} as ToolVersions;
  for (const key of keys) {
    if (!isNonEmptyString(value[key])) {
      throw new OpsError(`Backup manifest toolVersions.${key} is invalid`);
    }
    versions[key] = value[key];
  }
  return versions;
}

/** Validates the full manifest shape and returns it typed. */
export function validateManifest(value: unknown): BackupManifest {
  if (!isRecord(value)) {
    throw new OpsError('Backup manifest is invalid');
  }
  if (value.formatVersion !== 1) {
    throw new OpsError('Backup manifest formatVersion is unsupported');
  }
  if (
    !isNonEmptyString(value.createdAt) ||
    Number.isNaN(Date.parse(value.createdAt))
  ) {
    throw new OpsError('Backup manifest createdAt is invalid');
  }

  if (!isRecord(value.database)) {
    throw new OpsError('Backup manifest database section is invalid');
  }
  const database = value.database;
  if (!isNonEmptyString(database.name)) {
    throw new OpsError('Backup manifest database.name is invalid');
  }
  if (database.dumpFile !== DATABASE_DUMP_FILE) {
    throw new OpsError('Backup manifest database.dumpFile is invalid');
  }
  if (!isNonNegativeInteger(database.dumpBytes) || database.dumpBytes === 0) {
    throw new OpsError('Backup manifest database.dumpBytes is invalid');
  }
  if (!isSha256(database.dumpSha256)) {
    throw new OpsError('Backup manifest database.dumpSha256 is invalid');
  }
  const rowCounts = validateRowCounts(database.rowCounts);
  const toolVersions = validateToolVersions(database.toolVersions);

  if (!isRecord(value.uploads)) {
    throw new OpsError('Backup manifest uploads section is invalid');
  }
  const uploads = value.uploads;
  if (uploads.archiveFile !== UPLOADS_ARCHIVE_FILE) {
    throw new OpsError('Backup manifest uploads.archiveFile is invalid');
  }
  if (
    !isNonNegativeInteger(uploads.archiveBytes) ||
    uploads.archiveBytes === 0
  ) {
    throw new OpsError('Backup manifest uploads.archiveBytes is invalid');
  }
  if (!isSha256(uploads.archiveSha256)) {
    throw new OpsError('Backup manifest uploads.archiveSha256 is invalid');
  }
  if (!isNonNegativeInteger(uploads.fileCount)) {
    throw new OpsError('Backup manifest uploads.fileCount is invalid');
  }
  if (!isNonNegativeInteger(uploads.totalBytes)) {
    throw new OpsError('Backup manifest uploads.totalBytes is invalid');
  }

  return {
    formatVersion: 1,
    createdAt: value.createdAt,
    database: {
      name: database.name,
      dumpFile: DATABASE_DUMP_FILE,
      dumpBytes: database.dumpBytes,
      dumpSha256: database.dumpSha256,
      rowCounts,
      toolVersions,
    },
    uploads: {
      archiveFile: UPLOADS_ARCHIVE_FILE,
      archiveBytes: uploads.archiveBytes,
      archiveSha256: uploads.archiveSha256,
      fileCount: uploads.fileCount,
      totalBytes: uploads.totalBytes,
    },
  };
}

/** Atomically writes `manifest.json` with restricted file permissions. */
export async function writeManifest(
  backupDir: string,
  manifest: BackupManifest,
): Promise<string> {
  const manifestPath = path.join(backupDir, MANIFEST_FILE_NAME);
  if (!isPathInside(backupDir, manifestPath)) {
    throw new OpsError('Backup manifest path escapes the backup directory');
  }

  const tempPath = `${manifestPath}.tmp-${String(process.pid)}`;
  try {
    await writeFile(tempPath, `${JSON.stringify(manifest, null, 2)}\n`, {
      encoding: 'utf8',
      mode: 0o600,
    });
    await rename(tempPath, manifestPath);
  } catch (error) {
    await rm(tempPath, { force: true }).catch(() => undefined);
    throw error;
  }
  return manifestPath;
}

/**
 * Reads `manifest.json` and verifies both artifact sizes and SHA-256
 * checksums. Any missing, unsafe, or mismatching artifact fails before the
 * caller touches the restore target.
 */
export async function readAndVerifyBackup(
  backupDirInput: string,
): Promise<VerifiedBackup> {
  const backupDir = path.resolve(backupDirInput);

  let backupStats;
  try {
    backupStats = await lstat(backupDir);
  } catch {
    throw new OpsError('Backup directory does not exist');
  }
  if (backupStats.isSymbolicLink() || !backupStats.isDirectory()) {
    throw new OpsError('Backup directory must be a real directory');
  }

  const manifestPath = path.join(backupDir, MANIFEST_FILE_NAME);
  if (!isPathInside(backupDir, manifestPath)) {
    throw new OpsError('Backup manifest path escapes the backup directory');
  }

  let manifestStats;
  try {
    manifestStats = await lstat(manifestPath);
  } catch {
    throw new OpsError('Backup manifest is missing');
  }
  if (manifestStats.isSymbolicLink() || !manifestStats.isFile()) {
    throw new OpsError('Backup manifest must be a regular file');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(await readFile(manifestPath, 'utf8'));
  } catch {
    throw new OpsError('Backup manifest is not valid JSON');
  }
  const manifest = validateManifest(parsed);

  const dumpPath = path.join(backupDir, manifest.database.dumpFile);
  const archivePath = path.join(backupDir, manifest.uploads.archiveFile);

  await verifyArtifact(
    backupDir,
    dumpPath,
    'database.dump',
    manifest.database.dumpBytes,
    manifest.database.dumpSha256,
  );
  await verifyArtifact(
    backupDir,
    archivePath,
    'uploads.tar.gz',
    manifest.uploads.archiveBytes,
    manifest.uploads.archiveSha256,
  );

  return { backupDir, manifest, dumpPath, archivePath };
}

async function verifyArtifact(
  backupDir: string,
  artifactPath: string,
  label: string,
  expectedBytes: number,
  expectedSha256: string,
): Promise<void> {
  if (!isPathInside(backupDir, artifactPath)) {
    throw new OpsError(
      `Backup artifact path escapes the backup directory: ${label}`,
    );
  }

  const actualBytes = await regularFileBytes(artifactPath, label);
  if (actualBytes !== expectedBytes) {
    throw new OpsError(`Size mismatch for ${label}`);
  }

  const actualSha256 = await sha256File(artifactPath);
  if (actualSha256 !== expectedSha256) {
    throw new OpsError(`Checksum mismatch for ${label}`);
  }
}
