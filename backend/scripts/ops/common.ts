import { spawnSync } from 'node:child_process';
import type { SpawnSyncReturns } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  createReadStream,
  existsSync,
  readdirSync,
  realpathSync,
  statSync,
} from 'node:fs';
import { lstat } from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
import { validateDatabaseUrl } from '../../src/config/env.validation';

/** Safe, operator-facing error whose message never includes secrets. */
export class OpsError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'OpsError';
  }
}

export interface DatabaseConfig {
  url: string;
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
  query: URLSearchParams;
}

export interface RowCounts {
  users: number;
  asset_categories: number;
  assets: number;
  assetsActive: number;
  assetsSoftDeleted: number;
}

const CONNECTION_URL_PATTERN = /\bpostgres(?:ql)?:\/\/[^\s"'<>]+/gi;
const DEFAULT_API_PORT = 3000;

/**
 * Removes credential values and PostgreSQL connection URLs from any text that
 * may be written to stdout/stderr or embedded in an error message.
 */
export function redactSecrets(
  text: string,
  secrets: readonly (string | undefined | null)[],
): string {
  const unique = Array.from(
    new Set(
      secrets.filter(
        (secret): secret is string =>
          typeof secret === 'string' && secret.length > 0,
      ),
    ),
  ).sort((left, right) => right.length - left.length);

  let result = text;

  for (const secret of unique) {
    result = result.split(secret).join('[REDACTED]');
    const encoded = encodeURIComponent(secret);
    if (encoded !== secret) {
      result = result.split(encoded).join('[REDACTED]');
    }
  }

  return result.replace(CONNECTION_URL_PATTERN, 'postgres://[REDACTED]');
}

/** Collects every secret-like value available to an operations script. */
export function collectSecrets(env: NodeJS.ProcessEnv): string[] {
  const secrets: Array<string | undefined> = [
    env.DATABASE_URL,
    env.TEST_DATABASE_URL,
    env.JWT_SECRET,
    env.PGPASSWORD,
    env.SEED_ADMIN_PASSWORD,
    env.BOOTSTRAP_ADMIN_PASSWORD,
    env.DEMO_PASSWORD,
  ];

  for (const urlValue of [env.DATABASE_URL, env.TEST_DATABASE_URL]) {
    const trimmed = urlValue?.trim();
    if (!trimmed) {
      continue;
    }

    try {
      const parsed = new URL(trimmed);
      if (parsed.password.length > 0) {
        secrets.push(parsed.password);
        try {
          secrets.push(decodeURIComponent(parsed.password));
        } catch {
          // Keep the raw password value only.
        }
      }
    } catch {
      // Invalid URLs are reported without echoing their value.
    }
  }

  return secrets.filter((secret): secret is string => Boolean(secret));
}

/** Formats an error for stderr with all known secrets removed. */
export function formatCliError(
  error: unknown,
  env: NodeJS.ProcessEnv = process.env,
): string {
  const message = error instanceof Error ? error.message : String(error);
  return redactSecrets(message, collectSecrets(env));
}

/** Runs an async CLI entry point, mapping failures to a redacted exit code 1. */
export function runCli(main: () => Promise<void>): void {
  main().catch((error: unknown) => {
    process.stderr.write(`error: ${formatCliError(error)}\n`);
    process.exitCode = 1;
  });
}

/** Returns a trimmed, non-empty environment variable or throws a safe error. */
export function requireEnvValue(env: NodeJS.ProcessEnv, name: string): string {
  const raw = env[name];
  if (raw === undefined || raw.trim() === '') {
    throw new OpsError(`${name} is required`);
  }
  return raw.trim();
}

/**
 * Validates `DATABASE_URL` with the shared application validator and splits it
 * into libpq-friendly parts. Errors never include the URL value.
 */
export function parseDatabaseConfig(env: NodeJS.ProcessEnv): DatabaseConfig {
  let url: string;
  try {
    url = validateDatabaseUrl(env.DATABASE_URL, 'DATABASE_URL');
  } catch (error) {
    throw new OpsError(
      error instanceof Error ? error.message : 'DATABASE_URL is invalid',
    );
  }

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new OpsError('DATABASE_URL is invalid');
  }

  let database: string;
  let user: string;
  let password: string;
  try {
    database = decodeURIComponent(parsed.pathname.replace(/^\//, ''));
    user = decodeURIComponent(parsed.username);
    password = decodeURIComponent(parsed.password);
  } catch {
    throw new OpsError('DATABASE_URL contains invalid percent-encoding');
  }

  if (database === '') {
    throw new OpsError('DATABASE_URL must include a database name');
  }

  if (user === '') {
    throw new OpsError('DATABASE_URL must include a user name');
  }

  const portText = parsed.port === '' ? '5432' : parsed.port;
  const port = Number(portText);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new OpsError('DATABASE_URL must include a valid port number');
  }

  const host = parsed.hostname.replace(/^\[/, '').replace(/\]$/, '');
  if (host === '') {
    throw new OpsError('DATABASE_URL must include a host name');
  }

  return {
    url,
    host,
    port,
    user,
    password,
    database,
    query: parsed.searchParams,
  };
}

/** Resolves a directory path from the environment, rejecting unsafe shapes. */
export function resolveDirectorySetting(
  env: NodeJS.ProcessEnv,
  name: string,
  options: { defaultPath?: string } = {},
): string {
  const raw =
    env[name] !== undefined && env[name].trim() !== ''
      ? env[name].trim()
      : options.defaultPath;

  if (raw === undefined) {
    throw new OpsError(`${name} is required`);
  }

  const resolved = path.resolve(raw);
  assertNotFilesystemRoot(resolved, name);
  return resolved;
}

/** Refuses `/`, a drive root, or any other filesystem root as an operand. */
export function assertNotFilesystemRoot(
  targetPath: string,
  label: string,
): void {
  const resolved = path.resolve(targetPath);
  if (path.dirname(resolved) === resolved) {
    throw new OpsError(`${label} must not be the filesystem root`);
  }
}

function normalizeForComparison(targetPath: string): string {
  const resolved = path.resolve(targetPath);
  return process.platform === 'win32' ? resolved.toLowerCase() : resolved;
}

/** True when `candidate` equals `parent` or is nested inside it. */
export function isPathInside(parent: string, candidate: string): boolean {
  const relative = path.relative(
    normalizeForComparison(parent),
    normalizeForComparison(candidate),
  );
  return (
    relative === '' ||
    (!relative.startsWith('..') && !path.isAbsolute(relative))
  );
}

/** Refuses an operand that is equal to or nested inside `parent`. */
export function assertOutsideDirectory(
  parent: string,
  candidate: string,
  message: string,
): void {
  if (isPathInside(parent, candidate)) {
    throw new OpsError(message);
  }
}

/**
 * Resolves the deepest existing ancestor with realpath so containment checks
 * remain valid for paths that do not exist yet and for symlinked parents.
 */
export function canonicalizePath(inputPath: string): string {
  const resolved = path.resolve(inputPath);
  let current = resolved;
  const suffix: string[] = [];

  while (!existsSync(current)) {
    const parent = path.dirname(current);
    if (parent === current) {
      return resolved;
    }
    suffix.unshift(path.basename(current));
    current = parent;
  }

  let real: string;
  try {
    real = realpathSync.native(current);
  } catch {
    real = realpathSync(current);
  }
  return suffix.length === 0 ? real : path.join(real, ...suffix);
}

/** Ensures an existing path is a real directory (not a symbolic link). */
export async function assertExistingRealDirectory(
  targetPath: string,
  label: string,
): Promise<string> {
  let stats;
  try {
    stats = await lstat(targetPath);
  } catch {
    throw new OpsError(`${label} does not exist`);
  }

  if (stats.isSymbolicLink()) {
    throw new OpsError(`${label} must not be a symbolic link`);
  }

  if (!stats.isDirectory()) {
    throw new OpsError(`${label} must be a directory`);
  }

  return realpathSync.native(targetPath);
}

/** Streams SHA-256 over a file without loading it into memory. */
export async function sha256File(filePath: string): Promise<string> {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(filePath)) {
    hash.update(chunk as Buffer);
  }
  return hash.digest('hex');
}

/** Returns a regular file's byte size, rejecting symbolic links. */
export async function regularFileBytes(
  filePath: string,
  label: string,
): Promise<number> {
  let stats;
  try {
    stats = await lstat(filePath);
  } catch {
    throw new OpsError(`${label} is missing`);
  }

  if (stats.isSymbolicLink() || !stats.isFile()) {
    throw new OpsError(`${label} must be a regular file`);
  }

  return stats.size;
}

/** Builds a libpq child environment; credentials never appear in argv. */
export function buildPgEnv(
  config: DatabaseConfig,
  baseEnv: NodeJS.ProcessEnv = process.env,
): NodeJS.ProcessEnv {
  const childEnv: NodeJS.ProcessEnv = {
    ...baseEnv,
    PGHOST: config.host,
    PGPORT: String(config.port),
    PGUSER: config.user,
    PGDATABASE: config.database,
    PGCONNECT_TIMEOUT: '10',
  };

  if (config.password.length > 0) {
    childEnv.PGPASSWORD = config.password;
  } else {
    delete childEnv.PGPASSWORD;
  }

  delete childEnv.PGSERVICE;
  delete childEnv.PGSERVICEFILE;

  const sslmode = config.query.get('sslmode');
  if (sslmode !== null && sslmode !== '') {
    childEnv.PGSSLMODE = sslmode;
  }

  return childEnv;
}

function listVersionDirectories(baseDir: string): string[] {
  try {
    return readdirSync(baseDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort((left, right) => {
        const leftNumber = Number(left.replace(/\D+/g, ''));
        const rightNumber = Number(right.replace(/\D+/g, ''));
        if (
          Number.isFinite(leftNumber) &&
          Number.isFinite(rightNumber) &&
          leftNumber !== rightNumber
        ) {
          return rightNumber - leftNumber;
        }
        return right.localeCompare(left);
      });
  } catch {
    return [];
  }
}

export type PgToolName = 'pg_dump' | 'pg_restore' | 'psql';

/**
 * Finds a local PostgreSQL tool. Search order: `PG_BIN`, `PATH`, then common
 * Windows/macOS/Linux installation folders (newest version first).
 */
export function findPgTool(
  name: PgToolName,
  env: NodeJS.ProcessEnv = process.env,
): string {
  const isWindows = process.platform === 'win32';
  const executable = isWindows ? `${name}.exe` : name;
  const candidates: string[] = [];

  const pgBin = env.PG_BIN?.trim();
  if (pgBin) {
    candidates.push(path.join(pgBin, executable));
  }

  const pathValue = env.PATH ?? env.Path ?? '';
  for (const dir of pathValue.split(path.delimiter)) {
    if (dir.trim() !== '') {
      candidates.push(path.join(dir.trim(), executable));
    }
  }

  if (isWindows) {
    for (const base of [
      'C:\\Program Files\\PostgreSQL',
      'C:\\Program Files (x86)\\PostgreSQL',
      'C:\\PostgreSQL',
    ]) {
      for (const version of listVersionDirectories(base)) {
        candidates.push(path.join(base, version, 'bin', executable));
      }
    }
  } else {
    for (const version of listVersionDirectories('/usr/lib/postgresql')) {
      candidates.push(path.join('/usr/lib/postgresql', version, 'bin', name));
    }
    for (const dir of [
      '/usr/local/pgsql/bin',
      '/usr/local/bin',
      '/usr/bin',
      '/opt/homebrew/bin',
      '/opt/local/bin',
    ]) {
      candidates.push(path.join(dir, name));
    }
  }

  for (const candidate of candidates) {
    try {
      if (existsSync(candidate) && statSync(candidate).isFile()) {
        return candidate;
      }
    } catch {
      // Continue searching.
    }
  }

  throw new OpsError(
    `Could not find ${name}. Add the PostgreSQL bin directory to PATH or set PG_BIN.`,
  );
}

export interface ToolResult {
  status: number;
  stdout: string;
  stderr: string;
}

/**
 * Runs a local tool synchronously with captured output. Non-zero exits and
 * spawn errors become `OpsError` messages with secrets redacted.
 */
export function runTool(
  label: string,
  toolPath: string,
  args: string[],
  options: {
    env: NodeJS.ProcessEnv;
    timeoutMs?: number;
    cwd?: string;
  },
): ToolResult {
  const result: SpawnSyncReturns<string> = spawnSync(toolPath, args, {
    cwd: options.cwd,
    env: options.env,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    timeout: options.timeoutMs ?? 10 * 60 * 1000,
    windowsHide: true,
  });

  const secrets = collectSecrets(options.env);
  const stdout = result.stdout ?? '';
  const stderr = result.stderr ?? '';
  const combined = [stderr.trim(), stdout.trim()]
    .filter((part) => part !== '')
    .join('\n');

  if (result.error) {
    throw new OpsError(
      `${label} failed: ${redactSecrets(result.error.message, secrets)}`,
    );
  }

  if (result.status !== 0) {
    const detail =
      combined === ''
        ? 'no diagnostic output'
        : redactSecrets(combined, secrets);
    throw new OpsError(
      `${label} failed (exit ${String(result.status)}): ${detail}`,
    );
  }

  return { status: result.status ?? 0, stdout, stderr };
}

/** Returns the version banner for a PostgreSQL tool. */
export function toolVersion(
  toolPath: string,
  env: NodeJS.ProcessEnv = process.env,
): string {
  const result = runTool(
    `${path.basename(toolPath)} --version`,
    toolPath,
    ['--version'],
    { env, timeoutMs: 15_000 },
  );
  const line = result.stdout
    .split(/\r?\n/)
    .map((entry) => entry.trim())
    .find((entry) => entry !== '');
  if (!line) {
    throw new OpsError(
      `Could not read the version of ${path.basename(toolPath)}`,
    );
  }
  return line;
}

/** Runs a single-value SQL query through psql and returns trimmed output. */
export function queryPsqlValue(
  dbConfig: DatabaseConfig,
  sql: string,
  env: NodeJS.ProcessEnv = process.env,
): string {
  const psql = findPgTool('psql', env);
  const result = runTool(
    'psql',
    psql,
    [
      '--no-psqlrc',
      '--no-password',
      '--tuples-only',
      '--no-align',
      '--quiet',
      '--set',
      'ON_ERROR_STOP=1',
      '--command',
      sql,
    ],
    { env: buildPgEnv(dbConfig, env), timeoutMs: 60_000 },
  );
  return result.stdout.trim();
}

const ROW_COUNT_SQL = `SELECT json_build_object(
  'users', (SELECT count(*) FROM "users"),
  'asset_categories', (SELECT count(*) FROM "asset_categories"),
  'assets', (SELECT count(*) FROM "assets"),
  'assetsActive', (SELECT count(*) FROM "assets" WHERE "deleted_at" IS NULL),
  'assetsSoftDeleted', (SELECT count(*) FROM "assets" WHERE "deleted_at" IS NOT NULL)
)::text;`;

/** Reads app table row counts (including soft-deleted assets) through psql. */
export function readRowCounts(
  dbConfig: DatabaseConfig,
  env: NodeJS.ProcessEnv = process.env,
): RowCounts {
  const raw = queryPsqlValue(dbConfig, ROW_COUNT_SQL, env);
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new OpsError('Could not read database row counts');
  }

  if (parsed === null || typeof parsed !== 'object') {
    throw new OpsError('Could not read database row counts');
  }

  const record = parsed as Record<string, unknown>;
  const keys: Array<keyof RowCounts> = [
    'users',
    'asset_categories',
    'assets',
    'assetsActive',
    'assetsSoftDeleted',
  ];
  const counts = {} as RowCounts;
  for (const key of keys) {
    const value = record[key];
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
      throw new OpsError('Could not read database row counts');
    }
    counts[key] = value;
  }
  return counts;
}

const CLEAN_DATABASE_SQL = `SELECT (
  (SELECT count(*)
     FROM pg_class c
     JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relkind IN ('r', 'p', 'S')
      AND NOT EXISTS (
        SELECT 1 FROM pg_depend d
         WHERE d.objid = c.oid AND d.deptype = 'e'
      ))
  + (SELECT count(*)
       FROM pg_type t
       JOIN pg_namespace n ON n.oid = t.typnamespace
      WHERE n.nspname = 'public'
        AND t.typtype IN ('e', 'd')
        AND NOT EXISTS (
          SELECT 1 FROM pg_depend d
           WHERE d.objid = t.oid AND d.deptype = 'e'
        ))
)::text;`;

/**
 * Returns true only when the target database has no application tables,
 * sequences, enum/domain types, or sequences outside installed extensions.
 */
export function isTargetDatabaseClean(
  dbConfig: DatabaseConfig,
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  const value = queryPsqlValue(dbConfig, CLEAN_DATABASE_SQL, env);
  return value === '0';
}

type ProbeResult = 'open' | 'closed' | 'unknown';

function probeTcp(
  host: string,
  port: number,
  timeoutMs: number,
): Promise<ProbeResult> {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host, port });
    let settled = false;

    const finish = (value: ProbeResult): void => {
      if (settled) {
        return;
      }
      settled = true;
      socket.destroy();
      resolve(value);
    };

    socket.setTimeout(timeoutMs);
    socket.once('connect', () => finish('open'));
    socket.once('timeout', () => finish('unknown'));
    socket.once('error', () => finish('closed'));
  });
}

/**
 * Maintenance-window guard: confirms the API port is closed before a backup
 * or restore touches data. `PORT` defaults to the app default 3000 and must
 * match the API's configured port.
 */
export async function assertApiStopped(
  env: NodeJS.ProcessEnv = process.env,
): Promise<{ host: string; port: number }> {
  const rawPort = env.PORT?.trim();
  const portText =
    rawPort === undefined || rawPort === ''
      ? String(DEFAULT_API_PORT)
      : rawPort;
  if (!/^\d+$/.test(portText)) {
    throw new OpsError('PORT must be an integer between 1 and 65535');
  }
  const port = Number(portText);
  if (port < 1 || port > 65535) {
    throw new OpsError('PORT must be an integer between 1 and 65535');
  }

  const host = '127.0.0.1';
  const probe = await probeTcp(host, port, 1000);

  if (probe === 'open') {
    throw new OpsError(
      `The API appears to be running on ${host}:${port}. Stop the API before running this maintenance operation.`,
    );
  }

  if (probe === 'unknown') {
    throw new OpsError(
      `Could not confirm that the API is stopped on ${host}:${port}. Stop the API and retry.`,
    );
  }

  return { host, port };
}
