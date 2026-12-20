# Backup, Restore, and Log Operations

This guide covers local backup and restore for GeoWathiq's PostgreSQL/PostGIS
database and uploaded photos, plus rotation, retention, and access rules for
structured technical and security logs. It implements
[TASK-022](../../SDD/tasks/TASK-022-backup-restore-and-log-operations.md) under
[TDR-017](../../SDD/tdrs/TDR-017-local-only-deferred-hosting.md),
[TDR-016](../../SDD/tdrs/TDR-016-photo-storage-local-disk.md),
[PRD-044](../../SDD/prds/PRD-044-business-audit-and-technical-logging.md), and
the delivery procedure in
[DELIVERY-AND-OPERATIONS](../../SDD/engineering-plan/DELIVERY-AND-OPERATIONS.md).

All commands below run from the `backend/` directory. The operations scripts are
TypeScript files executed with the project's local `ts-node`; they read
configuration only from environment variables (including values loaded with
Node's `--env-file-if-exists=.env`).

## 1. Scope

A backup captures one consistent local snapshot of:

- **PostgreSQL/PostGIS database**: schema, migrations history, enums, the
  `asset_number_seq` sequence state, users (including Argon2id password hashes),
  asset categories, and all assets, including **retained soft-deleted rows**
  (`assets.deleted_at IS NOT NULL`) and their asset numbers, category
  relationships, and metadata.
- **Uploads directory (`UPLOADS_DIR`)**: every regular file under the directory,
  including photos referenced by active assets and any retained photo files for
  soft-deleted assets that are still stored on disk. Files are archived with
  relative POSIX paths and verified by count and total bytes.

Notes and exclusions:

- Soft-deleted rows are restored because they remain in the database snapshot;
  photos that were physically deleted earlier cannot be restored from disk.
- The database dump is a custom-format `pg_dump` created with `--no-owner`,
  `--no-privileges`, and `--no-comments`. It excludes the PostGIS reference table
  data (`public.spatial_ref_sys`), which the PostGIS extension owns and seeds in
  each database.
- The database extensions (`postgis`, `pg_trgm`) are not installed by the dump
  into a non-superuser role; see [Restore preconditions](#4-restore-preconditions).
- Backup files contain password hashes and application data: treat every backup
  directory as sensitive.
- Cloud or production backup automation, point-in-time recovery, and the
  clean-machine delivery runbook ([TASK-024](../../SDD/tasks/TASK-024-local-trial-delivery-runbook.md))
  are out of scope.

## 2. Configuration and preconditions

Required environment variables:

| Variable | Used by | Meaning |
|---|---|---|
| `DATABASE_URL` | backup, restore | PostgreSQL connection URL, validated by the application's own validator. Credentials are passed to local PostgreSQL tools through `PG*` environment variables, never on the command line. |
| `UPLOADS_DIR` | backup, restore | Existing photo storage directory for backup; empty or not-yet-existing target directory for restore. Must not be the filesystem root or a symbolic link. |
| `BACKUP_ROOT` | backup | Optional parent directory for timestamped backups; default `./backups`. Can also be passed as `--backup-root <directory>`. Must be outside `UPLOADS_DIR`. |
| `LOG_DIR` | rotate-logs | Optional log directory; default `./logs`. Must already exist and must not be the filesystem root or a symbolic link. |
| `LOG_RETENTION_DAYS` | rotate-logs | Optional integer retention in days; default `90`, minimum `1`. |
| `PORT` | backup, restore | Optional API port checked before the operation; default `3000`. Must match the API's port so the stopped-API guard is meaningful. |
| `PG_BIN` | backup, restore | Optional directory containing `pg_dump`, `pg_restore`, and `psql`. If omitted, tools are searched on `PATH` and common PostgreSQL installation folders. |
| `--env-file-if-exists=.env` | all scripts | Loads local environment values when present. The scripts themselves do not read `.env` implicitly. |

Machine preconditions:

- Node.js dependencies are installed in `backend/` (`node_modules` exists).
- Local PostgreSQL client tools matching the server are available
  (`pg_dump --version`, `pg_restore --version`, `psql --version`).
- The database is reachable and `DATABASE_URL` uses an account that can read the
  application schema; restore uses an account that can create the restored
  objects in the target database.
- The API is stopped for backup and restore. The scripts probe
  `127.0.0.1:$PORT`; if the port is open or the probe times out, they refuse to
  continue. There is no separate maintenance-marker file.
- Run operations as a technical/operations owner with restrictive file
  permissions (section 8).

## 3. Backup procedure

### Maintenance window

1. Announce/enter the local maintenance window and stop the API process (for
   example `Ctrl+C` in the terminal running `yarn start:dev` or `yarn start:prod`,
   or stop the service that owns it).
2. Confirm nothing is listening on the API port (`PORT`, default `3000`).
3. Run the backup command from `backend/`.
4. Confirm exit code `0`, an empty stderr, and the JSON summary on stdout.
5. Restart the API and verify `/api/v1/health`.

### Command

```bash
# From backend/
node --env-file-if-exists=.env ./node_modules/ts-node/dist/bin.js \
  scripts/ops/backup.ts --backup-root ./backups
```

Use `BACKUP_ROOT` instead of `--backup-root` if you prefer environment
configuration. `--help` prints usage without touching data.

### What the backup script does

- Validates `DATABASE_URL`, resolves `UPLOADS_DIR` (must exist as a real
  directory), and refuses a `BACKUP_ROOT` or backup directory inside
  `UPLOADS_DIR`.
- Checks that the API port is closed before touching data.
- Reads row counts for `users`, `asset_categories`, `assets`, active assets, and
  soft-deleted assets.
- Creates a hidden `.partial` staging directory under `BACKUP_ROOT`, dumps the
  database to `database.dump`, creates `uploads.tar.gz`, computes SHA-256
  checksums and byte sizes, and writes `manifest.json`.
- Atomically renames the staged directory to
  `geowathiq-backup-<YYYYMMDDTHHMMSSZ>` (UTC timestamp). If the destination
  already exists, it refuses to overwrite. On any failure it removes the staged
  directory and exits non-zero, leaving no partial manifest or final directory.
- Prints only a JSON summary to stdout; failures write a redacted `error:` line
  to stderr and set exit code `1`. Database passwords, connection URLs, and
  known secret environment variables are redacted.

### Backup directory contents

```text
geowathiq-backup-<UTC timestamp>/
  database.dump      PostgreSQL custom-format dump
  uploads.tar.gz     gzip-compressed tar of regular files under UPLOADS_DIR
  manifest.json      Format version 1 metadata and integrity values
```

`manifest.json` has this shape:

```json
{
  "formatVersion": 1,
  "createdAt": "2026-12-18T09:27:36.000Z",
  "database": {
    "name": "geowathiq",
    "dumpFile": "database.dump",
    "dumpBytes": 465278,
    "dumpSha256": "<64 lowercase hex characters>",
    "rowCounts": {
      "users": 50,
      "asset_categories": 10,
      "assets": 10100,
      "assetsActive": 10000,
      "assetsSoftDeleted": 100
    },
    "toolVersions": {
      "pgDump": "pg_dump (PostgreSQL) 19.0",
      "pgRestore": "pg_restore (PostgreSQL) 19.0",
      "psql": "psql (PostgreSQL) 19.0",
      "node": "v26.15.0"
    }
  },
  "uploads": {
    "archiveFile": "uploads.tar.gz",
    "archiveBytes": 24277,
    "archiveSha256": "<64 lowercase hex characters>",
    "fileCount": 500,
    "totalBytes": 89750
  }
}
```

The manifest contains counts, sizes, versions, and checksums only; it never
contains database credentials.

### Manual checksum verification

The restore script always verifies the manifest and both artifacts before making
changes. Operators can also verify a backup independently:

```bash
# POSIX
cd <backup-directory>
sha256sum database.dump uploads.tar.gz
# Compare each value with database.dumpSha256 and uploads.archiveSha256 in manifest.json
```

```powershell
# Windows PowerShell
Get-FileHash -Algorithm SHA256 .\database.dump, .\uploads.tar.gz
# Compare each Hash value (case-insensitive) with manifest.json
```

`pg_restore --list database.dump` can inspect the dump table of contents without
restoring it.

## 4. Restore preconditions

Restore is intentionally strict and only targets a clean database and an empty
uploads directory:

- **API stopped** on `127.0.0.1:$PORT` (same probe as backup).
- **Backup directory** exists as a real directory (not a symlink) and contains a
  valid `manifest.json`, `database.dump`, and `uploads.tar.gz` whose sizes and
  SHA-256 values match the manifest, and whose upload counts/totals are
  consistent.
- **Target database is clean**: no application tables, sequences, enum/domain
  types, or migrations table in schema `public`; objects owned by installed
  extensions are ignored. Do not point restore at the live database while it
  still has application tables.
- **Required extensions are available in the target database**: `postgis` and
  `pg_trgm` must already be installed (as `yarn migration:run` expects). Create
  them once with a role that can install extensions, for example as the
  PostgreSQL superuser:

  ```sql
  CREATE EXTENSION IF NOT EXISTS postgis;
  CREATE EXTENSION IF NOT EXISTS pg_trgm;
  ```

  The restore role must be able to create the application tables, types, and
  sequence in the target database.
- **Target `UPLOADS_DIR`** is either not present yet or is an existing empty real
  directory. Its parent directory must exist as a real directory. `UPLOADS_DIR`
  and the backup directory must not contain each other in either direction.
- **Nothing in the backup is modified or deleted** by restore.

Preparing a clean local target typically means dropping and recreating the
database (or dropping the application tables/types/sequence shown in section 6
of the drill), then ensuring the extensions exist and the uploads directory is
empty.

## 5. Restore procedure and rollback

### Command

```bash
# From backend/
node --env-file-if-exists=.env ./node_modules/ts-node/dist/bin.js \
  scripts/ops/restore.ts --backup ./backups/geowathiq-backup-20261218T092736Z
```

`--backup <directory>` is required. `--help` prints usage.

### What the restore script does

1. Validates required variables and paths, verifies the backup manifest and
   checksums read-only, checks the uploads target is empty, checks the API is
   stopped, and checks the target database is clean. Any failure here happens
   before any change.
2. Extracts the uploads archive into a hidden sibling staging directory next to
   `UPLOADS_DIR` and verifies extracted file count and total bytes against the
   manifest. Archive entries with absolute paths, `..`, backslashes, duplicates,
   links, or unsupported types are rejected.
3. Restores the database with `pg_restore --no-owner --no-privileges
   --no-password --single-transaction --exit-on-error`. A database error rolls
   the restore transaction back.
4. Compares restored row counts (including active and soft-deleted assets) with
   the manifest.
5. Only after database and uploads staging succeed, moves the staged uploads
   directory into place. Temporary staging is always removed in a `finally`
   block.
6. Prints a JSON summary containing restored counts, uploads stats, and the next
   step. It never prints credentials, and it never deletes the backup directory.

### After restore: start and verify

1. Start the API (`yarn start:dev` or `yarn start:prod` as appropriate for the
   environment).
2. Check `GET /api/v1/health` returns `200` with `database: "up"`.
3. Sign in as a known account and verify:
   - asset total and a sample of asset numbers/names match pre-backup values;
   - category names match;
   - an authenticated `GET /api/v1/photos/<photo_path>` returns the expected image
     bytes and an anonymous request returns `401`.
4. Do not start the API before restore succeeds; the restore summary's
   `nextStep` repeats this.

### Rollback and staging cleanup

- **Before promotion**: if restore fails during verification, uploads
  extraction, or database restore, the database transaction rolls back, the
  uploads staging directory is removed automatically, the uploads target remains
  empty, and the backup is untouched. Fix the cause (for example install missing
  extensions or free the API port), confirm the target database is clean and
  uploads is empty, then re-run restore.
- **Partial target state**: if an operator interrupt or filesystem error leaves
  application tables in the target after a failed attempt, drop the application
  schema objects again (section 6 destructive-change list) or recreate the clean
  target database, empty `UPLOADS_DIR`, and retry from the same unchanged
  backup. No rollback deletes or modifies the backup directory.
- **Leftover staging**: staging directories use names beginning
  `.geowathiq-uploads-restore-` in the parent of `UPLOADS_DIR` (and archive
  temporary tar files use `.geowathiq-archive-`). They are normally removed on
  exit; if a process was killed, remove leftover hidden staging entries manually
  only after confirming no restore is running and that `UPLOADS_DIR` is empty.

## 6. Restore drill

Run this drill on a disposable local database and disposable uploads directory
(for example a dedicated demo database), never on data you cannot lose. The
drill below seeds the documented demo dataset, backs it up, destroys the local
application schema and uploads, restores from the backup, and verifies the
result. Do not record passwords, connection URLs, tokens, or password hashes in
drill notes.

### Drill steps

1. **Prepare a disposable environment**: point `DATABASE_URL` at the disposable
   database, `UPLOADS_DIR` at an empty temporary directory, and `LOG_DIR` at a
   temporary directory. Confirm PostgreSQL tools are found (`PG_BIN` if needed)
   and stop the API.
2. **Seed demo data** (freshly migrated, empty disposable database):

   ```bash
   yarn migration:run
   # Set DEMO_PASSWORD in the environment; do not write it into notes or files.
   yarn seed:demo
   ```

   Expected demo seed counts: 50 accounts, 10 categories, 10,100 assets
   (10,000 active and 100 soft-deleted), and 500 photo files.

3. **Record pre-backup state** for later comparison: row counts by table and
   soft-delete split, a digest of users (including password hashes), categories,
   assets (including asset numbers and `deleted_at`), the
   `asset_number_seq` state, and the file count/bytes/digest of `UPLOADS_DIR`.
4. **Run the backup** (section 3), confirm exit code `0` and empty stderr, and
   verify `manifest.json` checksums and counts. Confirm stdout/stderr do not
   contain the database password, demo password, or `DATABASE_URL`.
5. **Perform a destructive change** in the disposable target: drop
   `assets`, `asset_categories`, `users`, `migrations` (cascade), drop sequence
   `asset_number_seq`, drop types `asset_status`, `account_status`, `user_role`,
   and remove every file inside `UPLOADS_DIR` so it is empty. Leave the
   extensions in place.
6. **Run the restore** (section 5) with the API still stopped. Confirm exit code
   `0`, empty stderr, and that the backup directory contents are unchanged.
7. **Compare post-restore state** with step 3: row counts, user/password-hash
   digest, category digest, asset-numbers/assets digest, sequence state, and
   every restored upload file checksum, count, and total bytes must match. Confirm
   no hidden staging directory remains next to `UPLOADS_DIR`.
8. **Restart the API and verify**: `GET /api/v1/health` returns `200`; anonymous
   `GET /api/v1/photos/<key>` returns `401`; sign in succeeds; an authenticated
   asset request returns restored data; an authenticated photo request returns
   `200` with image content matching the restored file.

### Recorded drill result (2026-12-18)

The drill was run on the disposable local `geowathiq_test` database (not the
`geowathiq` database) using the demo seed, with PostgreSQL 19.0 tools and
Node.js v26.15.0. One demo photo was re-keyed to a storage-valid flat key before
backup so the authenticated photo endpoint could be exercised; all 500 photo
files remained in the dataset.

| Check | Result |
|---|---|
| Demo seed counts | 50 accounts, 10 categories, 10,100 assets (10,000 active + 100 soft-deleted), 500 photos |
| Backup created | `geowathiq-backup-20261218T092736Z` with `database.dump`, `uploads.tar.gz`, `manifest.json` |
| Backup sizes/counts | dump 465,278 bytes; uploads archive 24,277 bytes; 500 files, 89,750 bytes; row counts/users 50, categories 10, assets 10,100 (10,000 active, 100 soft-deleted) |
| Manifest checksum verification | `database.dump` and `uploads.tar.gz` SHA-256 values matched the manifest |
| Output redaction | No demo password or `DATABASE_URL` in stdout/stderr |
| Destructive change | App tables, sequence, and enums dropped; uploads cleared to empty |
| Restore | Exit `0`; row counts restored to 50 / 10 / 10,100 (10,000 / 100); 500 files, 89,750 bytes restored |
| Data comparison | User/password-hash, category, asset/asset-number, sequence, and restored photo-file digests all matched pre-backup state |
| Backup safety | Backup directory checksums unchanged after restore; no restore staging directory remained |
| API after restart | Health `200`; anonymous photo `401`; demo admin sign-in `200`; authenticated asset `200`; authenticated photo `200` (`image/png`, bytes matched restored file) |

Note for follow-up: the demo seed stores photo paths as
`assets/<asset-id>/<uuid>.<ext>`, while the photo endpoint serves flat
`<64-hex>.<ext>` keys. The drill re-keyed one photo as noted above; reconciling
demo photo paths with the photo route is outside TASK-022 scope.

## 7. Scheduled backups and log rotation

Backups must not run while the API is serving requests; the scripts enforce
this with the port check. Schedule them inside a maintenance window:

- **POSIX cron example** (stop API, run backup, restart API only on success):

  ```cron
  # Daily at 02:00 local time; adjust paths and the API stop/start commands.
  0 2 * * * cd /opt/geowathiq/backend && \
    systemctl stop geowathiq-api && \
    node --env-file-if-exists=.env ./node_modules/ts-node/dist/bin.js scripts/ops/backup.ts >> /var/log/geowathiq-backup.log 2>&1 && \
    systemctl start geowathiq-api
  ```

- **Windows Task Scheduler example**: create a daily task whose action runs
  `cmd /c` in `backend/` to stop the API service, run
  `node --env-file-if-exists=.env .\node_modules\ts-node\dist\bin.js scripts\ops\backup.ts`,
  and start the API. Configure the task to run only as the restricted operations
  account and alert on non-zero exit.

Schedule guidance:

- Keep the maintenance window short and expected; do not schedule during active
  use.
- Treat non-zero exits or non-empty stderr as failures; do not start the API as
  if backup succeeded until the failure is understood (the script leaves no
  partial final backup).
- Copy completed timestamped backup directories to a separate protected disk or
  offline location; a local backup on the same disk is not disaster protection.
- Periodically prune old backup directories according to your retention policy
  and periodically test restore using the drill in section 6. Backups are never
  deleted by the backup or restore scripts.
- Run log rotation on a schedule (for example daily shortly after 00:00 UTC so
  completed days can be compressed):

  ```cron
  # Daily at 00:15 UTC; use the same LOG_DIR as the API.
  15 0 * * * cd /opt/geowathiq/backend && node --env-file-if-exists=.env ./node_modules/ts-node/dist/bin.js scripts/ops/rotate-logs.ts >> /var/log/geowathiq-rotate.log 2>&1
  ```

- Keep rotation/retention configuration aligned: `LOG_DIR` and
  `LOG_RETENTION_DAYS` must match the API's values.

## 8. Structured log format

The API writes structured logs as **one JSON object per line** (NDJSON) to
stdout and to `LOG_DIR`. Each line has a UTC ISO timestamp, level, event name,
and event-specific fields. Request logs use route templates rather than raw
URLs and include identifiers/outcomes only. Example shape:

```json
{"requestId":"<uuid>","method":"GET","route":"/api/v1/assets/:id","statusCode":200,"durationMs":12,"actorId":"<uuid>","actorRole":"viewer","errorCode":null,"timestamp":"2026-12-18T09:00:00.000Z","level":"info","event":"http_request"}
{"category":"security","event":"auth_sign_in_failed","timestamp":"2026-12-18T09:00:01.000Z","level":"warn"}
```

### File naming and size convention

- Logs are partitioned by UTC date: `app-YYYY-MM-DD.log` is the active file.
- A file is rotated to the next numbered chunk when adding a line would exceed
  **10 MiB**: `app-YYYY-MM-DD.1.log`, `app-YYYY-MM-DD.2.log`, ..., up to
  `app-YYYY-MM-DD.999.log`; beyond that the API writes
  `app-YYYY-MM-DD.overflow.log` for that date.
- `rotate-logs` compresses completed past-day plain files to their `.gz` form
  (for example `app-2026-12-17.log.gz`) and handles plain and `.gz` versions of
  the base, numbered chunk, and overflow names.
- Logs are technical and security records for troubleshooting and security
  monitoring. They are **not a business audit trail** and do not replace the
  business records stored in PostgreSQL (see section 12).

## 9. Log rotation, retention, and access

### Command

```bash
# From backend/
node --env-file-if-exists=.env ./node_modules/ts-node/dist/bin.js \
  scripts/ops/rotate-logs.ts
```

`rotate-logs` takes no arguments; configure it with `LOG_DIR` (default
`./logs`) and `LOG_RETENTION_DAYS` (default `90`, minimum `1`). `--help` prints
usage.

### Rules enforced by `rotate-logs`

- Operates **only** on direct children of the configured `LOG_DIR`. The
  directory must exist as a real directory, must not be a symbolic link, and must
  not be the filesystem root. Every touched path is validated to stay inside
  `LOG_DIR`; paths escaping it are rejected.
- Recognizes only the application naming pattern
  `app-<YYYY-MM-DD>[.<chunk>|.overflow].log[.gz]` with a real calendar date.
  Non-matching files, directories, and invalid dates are left untouched and
  counted as ignored.
- All candidate entries are validated before any mutation. Symlinked log files
  and compression conflicts (a plain file whose `.gz` already exists) fail the
  run without deleting/overwriting unrelated files.
- **Compression**: plain files for past UTC days (`filename date < today UTC`)
  that are not yet expired are gzip-compressed atomically to `<name>.gz`; the
  original plain file is removed only after the compressed file is written.
  Today's active file is never compressed.
- **Retention**: matching plain or `.gz` files whose filename date is older than
  the cutoff are deleted. The cutoff date is the UTC date of
  `now - LOG_RETENTION_DAYS` days; files dated on the cutoff date are retained,
  files dated before it are deleted. Default storage therefore covers roughly the
  last `LOG_RETENTION_DAYS` UTC dates.
- Files outside `LOG_DIR` are never touched, and the script does not parse or
  print log content. It streams bytes only for gzip compression.
- Output is a single JSON summary — no log lines — for example:

  ```json
  {"logDir":"/opt/geowathiq/backend/logs","retentionDays":90,"cutoffDate":"2026-09-19","today":"2026-12-18","compressedCount":3,"deletedCount":3,"ignoredCount":4,"deletedBytes":12345,"compressionSavedBytes":6789,"freedBytes":19134}
  ```

  `deletedBytes` is the size of deleted expired files, `compressionSavedBytes`
  is the space saved by compressing past-day files, and `freedBytes` is their
  sum.

Retention is age-based in this task. Files that do not match the application
naming pattern are never deleted by `rotate-logs`.

### Restrictive permissions and restricted access

Logs, backups, uploads, and `.env` can contain sensitive operational or personal
data (including password hashes in backups and account/actor identifiers in
logs). Limit access to the technical/operations owners and the account running
the API and operations scripts. Do not serve `LOG_DIR` or backup directories
over HTTP and do not place backups inside `UPLOADS_DIR`.

**POSIX** (ownership to the `geowathiq` service/ops account; adjust paths):

```bash
chmod 700 /opt/geowathiq/backend/uploads /opt/geowathiq/backend/logs /opt/geowathiq/backups
chmod 600 /opt/geowathiq/backend/.env
find /opt/geowathiq/backend/logs /opt/geowathiq/backups -type f -exec chmod 600 {} +
# Restrict POSIX ACLs to the operations group if multiple operators exist:
setfacl -m u:geowathiq-ops:rwx,g::---,o::--- /opt/geowathiq/backend/backups
```

The scripts create directories with mode `0700` and files with mode `0600`
(subject to the process umask on POSIX).

**Windows** (NTFS ACLs; Node's mode bits do not enforce POSIX permissions on
Windows). Replace `OPSDOMAIN\geowathiq-ops` with the restricted operations
group/service account and keep Administrators only as required:

```powershell
icacls "D:\GeoWathiq\backend\backups" /inheritance:r /grant:r "OPSDOMAIN\geowathiq-ops:(OI)(CI)F" "BUILTIN\Administrators:(OI)(CI)F"
icacls "D:\GeoWathiq\backend\logs" /inheritance:r /grant:r "OPSDOMAIN\geowathiq-ops:(OI)(CI)F" "BUILTIN\Administrators:(OI)(CI)F"
icacls "D:\GeoWathiq\backend\uploads" /inheritance:r /grant:r "OPSDOMAIN\geowathiq-ops:(OI)(CI)F" "BUILTIN\Administrators:(OI)(CI)F"
icacls "D:\GeoWathiq\backend\.env" /inheritance:r /grant:r "OPSDOMAIN\geowathiq-ops:F" "BUILTIN\Administrators:F"
```

Verify permissions after creating new backup directories, log files, or
changing operators; do not grant `Users`, `Everyone`, or broad read access.

## 10. Secret-redaction rules

Never record secrets in logs, backup manifests, command output, tickets, chat,
or documentation. Specifically:

- **Application logs**: passwords, password hashes, session cookies,
  `Authorization` headers, JWTs/bearer tokens, CSRF tokens/secrets, and full
  request bodies or uploaded file contents must never be written. The structured
  logger recursively redacts sensitive keys (`password`, `hash`, `cookie`,
  `authorization`, `token`, `jwt`, `secret`, `csrf`, `body`, `payload`, `file`,
  and variants) to `[REDACTED]`, and redacts JWT-like strings, `Bearer` tokens,
  and session/cookie/token pairs inside free-form strings. Callers must still
  pass only identifiers and actions to security events.
- **Operations scripts**: connection credentials are passed to `pg_dump`,
  `pg_restore`, and `psql` via `PGHOST`/`PGPORT`/`PGUSER`/`PGDATABASE`/
  `PGPASSWORD`, never in command arguments. Tool output is captured, error
  messages and summaries are filtered to remove known secrets and any
  `postgres://`/`postgresql://` URL, and only JSON summaries/manifests are
  printed. Required-variable errors name the variable but never print its value.
- **Operators**: do not pass passwords or URLs as CLI arguments, do not paste
  `.env` contents or dump/manifest files into shared channels, and sanitize any
  drill result before recording it. Backups themselves contain password hashes
  and must stay in restricted storage.

## 11. Not a business audit trail

The structured logs described here are **technical and security logs** for
diagnostics, request/security monitoring, and retention/compliance support for
operations. They are **not a business audit trail**: they do not record every
business change, actor history, or before/after field values, and they must not
be used as the authoritative history of asset or account changes. Business data
history, where required, belongs in database records and approved product
requirements; soft-deleted asset rows are retained data, not an audit log.
