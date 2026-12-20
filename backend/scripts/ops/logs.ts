import { randomBytes } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { lstat, readdir, rename, rm, unlink } from 'node:fs/promises';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { createGzip } from 'node:zlib';
import {
  assertExistingRealDirectory,
  assertNotFilesystemRoot,
  isPathInside,
  OpsError,
  resolveDirectorySetting,
} from './common';

export const DEFAULT_LOG_RETENTION_DAYS = 90;

/** Matches the structured logger's dated files and chunks, plain or gzipped. */
export const LOG_FILE_PATTERN =
  /^app-(\d{4}-\d{2}-\d{2})(?:\.(\d+)|\.(overflow))?\.log(?:\.(gz))?$/;

const DAY_MS = 24 * 60 * 60 * 1000;

export interface LogOpsConfig {
  logDir: string;
  retentionDays: number;
}

export interface LogRotationOptions {
  logDir: string;
  retentionDays?: number;
  now?: Date;
}

export interface LogRotationSummary {
  logDir: string;
  retentionDays: number;
  cutoffDate: string;
  today: string;
  compressedCount: number;
  deletedCount: number;
  ignoredCount: number;
  deletedBytes: number;
  compressionSavedBytes: number;
  freedBytes: number;
}

interface ParsedLogFileName {
  dateStamp: string;
  isGzip: boolean;
}

/**
 * Parses `LOG_DIR` and `LOG_RETENTION_DAYS` with the approved defaults from
 * PROJECT-TECHNICAL-SPEC (`./logs`, `90`) and the same validation rules.
 */
export function parseLogOpsConfig(
  env: NodeJS.ProcessEnv = process.env,
): LogOpsConfig {
  const logDir = resolveDirectorySetting(env, 'LOG_DIR', {
    defaultPath: './logs',
  });

  const rawRetention = env.LOG_RETENTION_DAYS?.trim();
  let retentionDays = DEFAULT_LOG_RETENTION_DAYS;
  if (rawRetention !== undefined && rawRetention !== '') {
    if (!/^\d+$/.test(rawRetention)) {
      throw new OpsError('LOG_RETENTION_DAYS must be an integer at least 1');
    }
    const value = Number(rawRetention);
    if (!Number.isSafeInteger(value) || value < 1) {
      throw new OpsError('LOG_RETENTION_DAYS must be an integer at least 1');
    }
    retentionDays = value;
  }

  return { logDir, retentionDays };
}

/** Parses an app log filename; returns null for non-matching or bad dates. */
export function parseLogFileName(name: string): ParsedLogFileName | null {
  const match = LOG_FILE_PATTERN.exec(name);
  if (!match) {
    return null;
  }

  const dateStamp = match[1];
  const parsedDate = new Date(`${dateStamp}T00:00:00.000Z`);
  if (
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.toISOString().slice(0, 10) !== dateStamp
  ) {
    return null;
  }

  return { dateStamp, isGzip: match[4] === 'gz' };
}

/**
 * Resolves a direct child of `logDir` and rejects any path that escapes it.
 * Every path the rotation module touches goes through this guard.
 */
export function resolveLogPathInside(
  logDir: string,
  candidateName: string,
): string {
  const resolvedRoot = path.resolve(logDir);
  const resolved = path.resolve(resolvedRoot, candidateName);

  if (
    !isPathInside(resolvedRoot, resolved) ||
    resolved === resolvedRoot ||
    path.dirname(resolved) !== resolvedRoot
  ) {
    throw new OpsError(`Log path escapes LOG_DIR: ${candidateName}`);
  }

  return resolved;
}

/**
 * Rotates logs strictly inside `logDir`: expired matching files (older than
 * `retentionDays` by the UTC date in their filename) are deleted; completed
 * past-day plain files are gzip-compressed; non-matching files are ignored.
 * All entries are validated before any mutation, symlinks are rejected, and
 * file content is never parsed or printed.
 */
export async function rotateLogs(
  options: LogRotationOptions,
): Promise<LogRotationSummary> {
  const logDirInput = path.resolve(options.logDir);
  assertNotFilesystemRoot(logDirInput, 'LOG_DIR');
  const logDir = await assertExistingRealDirectory(logDirInput, 'LOG_DIR');

  const retentionDays = options.retentionDays ?? DEFAULT_LOG_RETENTION_DAYS;
  if (!Number.isSafeInteger(retentionDays) || retentionDays < 1) {
    throw new OpsError('LOG_RETENTION_DAYS must be an integer at least 1');
  }

  const now = options.now ?? new Date();
  const todayStamp = now.toISOString().slice(0, 10);
  const cutoffStamp = new Date(now.getTime() - retentionDays * DAY_MS)
    .toISOString()
    .slice(0, 10);

  const names = (await readdir(logDir)).sort((left, right) =>
    left < right ? -1 : left > right ? 1 : 0,
  );
  const nameSet = new Set(names);

  interface MatchedEntry {
    name: string;
    absolutePath: string;
    dateStamp: string;
    isGzip: boolean;
    size: number;
  }

  const entries: MatchedEntry[] = [];
  let ignoredCount = 0;

  for (const name of names) {
    const parsed = parseLogFileName(name);
    if (!parsed) {
      ignoredCount += 1;
      continue;
    }

    const absolutePath = resolveLogPathInside(logDir, name);
    const stats = await lstat(absolutePath);
    if (stats.isSymbolicLink()) {
      throw new OpsError(
        `Refusing to follow a symbolic link inside LOG_DIR: ${name}`,
      );
    }
    if (!stats.isFile()) {
      ignoredCount += 1;
      continue;
    }

    entries.push({
      name,
      absolutePath,
      dateStamp: parsed.dateStamp,
      isGzip: parsed.isGzip,
      size: stats.size,
    });
  }

  for (const entry of entries) {
    const isExpired = entry.dateStamp < cutoffStamp;
    const isCompressible =
      !entry.isGzip && entry.dateStamp < todayStamp && !isExpired;
    if (isCompressible && nameSet.has(`${entry.name}.gz`)) {
      throw new OpsError(
        `Cannot compress ${entry.name}: ${entry.name}.gz already exists`,
      );
    }
  }

  let compressedCount = 0;
  let deletedCount = 0;
  let deletedBytes = 0;
  let compressionSavedBytes = 0;

  for (const entry of entries) {
    if (entry.dateStamp >= cutoffStamp) {
      continue;
    }
    await unlink(resolveLogPathInside(logDir, entry.name));
    deletedCount += 1;
    deletedBytes += entry.size;
  }

  for (const entry of entries) {
    const isCompressible =
      !entry.isGzip &&
      entry.dateStamp < todayStamp &&
      entry.dateStamp >= cutoffStamp;
    if (!isCompressible) {
      continue;
    }

    const archivePath = resolveLogPathInside(logDir, `${entry.name}.gz`);
    const tempName = `.${entry.name}.gz.rotating-${String(process.pid)}-${randomBytes(4).toString('hex')}`;
    const tempPath = resolveLogPathInside(logDir, tempName);

    try {
      await pipeline(
        createReadStream(entry.absolutePath),
        createGzip({ level: 9 }),
        createWriteStream(tempPath, { mode: 0o600, flags: 'wx' }),
      );
      const archiveStats = await lstat(tempPath);
      if (!archiveStats.isFile()) {
        throw new OpsError(`Could not compress log file: ${entry.name}`);
      }
      await rename(tempPath, archivePath);
      await unlink(entry.absolutePath);
      compressedCount += 1;
      const saved = entry.size - archiveStats.size;
      if (saved > 0) {
        compressionSavedBytes += saved;
      }
    } catch (error) {
      await rm(tempPath, { force: true }).catch(() => undefined);
      throw error;
    }
  }

  return {
    logDir,
    retentionDays,
    cutoffDate: cutoffStamp,
    today: todayStamp,
    compressedCount,
    deletedCount,
    ignoredCount,
    deletedBytes,
    compressionSavedBytes,
    freedBytes: deletedBytes + compressionSavedBytes,
  };
}
