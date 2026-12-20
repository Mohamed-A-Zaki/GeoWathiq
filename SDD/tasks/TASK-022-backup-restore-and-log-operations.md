# TASK-022: Add local backup and restore operations for PostgreSQL and uploads plus log rotation, retention, and restricted-access guidance

- **Status:** Done
- **Date:** 2026-12-17
- **Feature:** None (project-wide)
- **Kind:** Build
- **Depends on:** [TASK-004](TASK-004-postgis-typeorm-foundation.md), [TASK-005](TASK-005-initial-schema-entities-and-constraints.md), [TASK-010](TASK-010-bootstrap-and-demo-seeds.md), [TASK-012](TASK-012-photo-storage-backend.md)
- **Blocked by:** None
- **Sources:** [PRD-039](../prds/PRD-039-first-release-scope-and-exclusions.md), [PRD-044](../prds/PRD-044-business-audit-and-technical-logging.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [TDR-013](../tdrs/TDR-013-typeorm-migrations.md), [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md), [TDR-017](../tdrs/TDR-017-local-only-deferred-hosting.md), [ARCH-014](../ARCHITECTURE.md#arch-014), [ARCH-027](../ARCHITECTURE.md#arch-027), [ARCH-038](../ARCHITECTURE.md#arch-038), DELIVERY-AND-OPERATIONS, [DB-015](../DATABASE.md#db-015)
- **Touches:** backend/scripts/ops, backend/test/ops, docs/operations/backup-restore-and-logs.md
- **Thread:** None
- **Issue:** [#128](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/128)

## What

Create local operations scripts and a procedure for consistent backup and restore of both the PostgreSQL/PostGIS database and the uploads directory, and for rotating, retaining, and restricting access to structured technical and security logs.

**Out of scope:** The clean-machine trial runbook and environment templates ([TASK-024](TASK-024-local-trial-delivery-runbook.md)), application request logging implementation ([TASK-001](TASK-001-backend-app-foundation-and-security.md)), and cloud or production backup automation (out of scope for the local trial).

## Why

[PRD-039](../prds/PRD-039-first-release-scope-and-exclusions.md) scopes the first release to a runnable local trial; [PRD-044](../prds/PRD-044-business-audit-and-technical-logging.md) requires technical and security logs with retention and restricted access and explicitly excludes a business audit trail; [TDR-017](../tdrs/TDR-017-local-only-deferred-hosting.md) selects local delivery; [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md) stores photos on local disk, so database rows and photo files must be backed up and restored consistently.

## How

1. Create cross-platform Node scripts in `backend/scripts/ops/` for local backup and restore using validated configuration (`DATABASE_URL`, `UPLOADS_DIR`), invoking local PostgreSQL tools to produce a custom-format database dump and archiving the uploads directory; never echo credentials or connection URLs with passwords.
2. Implement backup as a maintenance-window operation: require the API to be stopped (or document and check a maintenance marker), create a timestamped backup directory outside the served uploads tree containing `database.dump`, `uploads archive`, and a JSON manifest with timestamp, tool versions, row counts, file count, byte sizes, and SHA-256 checksums; fail non-zero and leave no partial manifest if any step fails.
3. Implement restore to a clean local target database and empty uploads directory after verifying manifest checksums: refuse if required variables are missing, target directories are unsafe, or checksums mismatch; restore database then uploads, never delete the existing backup, and require the API to start afterward; document rollback and cleanup of temporary staging.
4. Add `rotate-logs` behavior operating only inside the configured `LOG_DIR`: rotate/compress structured log files by the documented size/date convention, delete only rotated log files matching the app's naming pattern older than `LOG_RETENTION_DAYS` (approved default 90), reject paths outside `LOG_DIR`, and report counts and freed bytes without reading secret content; document restrictive directory/file permissions for POSIX and Windows and restricted access limited to technical/operations owners.
5. Write `docs/operations/backup-restore-and-logs.md` with scope (database + uploads + retained soft-deleted rows/photos), exact preconditions, commands, maintenance window, restore drill steps, checksum verification, scheduled-backup guidance, log JSON format, rotation/retention/access rules, secret-redaction rules (no passwords, hashes, cookies, JWTs, or full request bodies), and explicit note that logs are not a business audit trail.
6. Add script tests under `backend/test/ops/` using temporary directories and a local test database for manifest/checksum validation, unsafe path refusal, missing-variable failure, backup then destructive change then restore preserving active and soft-deleted rows, photos, categories, and hashed accounts, and log rotation deleting only expired matching files; run a documented local restore drill on the seeded demo data and record the drill result in the operations doc without secrets.

## Acceptance criteria

- **Given** a seeded local trial with accounts, categories, active and soft-deleted assets, and stored photos, **When** the backup script runs with the API stopped, **Then** a timestamped backup directory contains a database dump, uploads archive, and manifest with checksums, row counts, file count, and sizes, and stdout/stderr contain no database password or secret.
- **Given** that backup, **When** local data is modified or cleared and the restore script runs, **Then** database rows (including soft-deleted assets and the category in-use relationship), asset numbers, category names, and password hashes match the backup, every archived photo is present in `UPLOADS_DIR`, and an authenticated photo request succeeds after restart.
- **Given** a required variable is missing, a manifest checksum mismatches, or a backup or restore path escapes its allowed directories, **When** a script runs, **Then** it exits non-zero without deleting or overwriting existing data.
- **Given** `LOG_DIR` contains rotated log files older than `LOG_RETENTION_DAYS` days and newer or non-matching files, **When** log rotation runs, **Then** only expired matching log files are deleted, counts are reported, and no file outside `LOG_DIR` is touched.
- **Given** the operations documentation, **When** read by an operator, **Then** it specifies backup scope, maintenance stop/start steps, restore drill, log format, retention, restricted permissions, secret-redaction rules, and clarifies logs are technical/security logs rather than a business audit trail.
- **Given** the operations scripts and tests, **When** the script test suite, type-check, and lint/format checks run, **Then** all pass and the documented restore drill result is recorded without secrets.

## Blockers

None

## Open questions

None

## Planning decisions

**Q1:** Should TASK-022 be executed as planned in the approved Engineering Planning package?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned using the approved Engineering Planning package, stack, and scope | ✅ | ✅ |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen ([owner answer](../open-questions/ANSWERS-2026-12-17-tasks.md), 2026-12-17).

## Spec changes

None

## Implementation record

- **Started:** 2026-12-18
- **Finished:** 2026-12-18
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| backend/scripts/ops/common.ts | Created | Shared ops helpers: validated database URL parsing to libpq environment variables, secret redaction, directory/path containment guards, PostgreSQL tool discovery and execution, `psql` row counts and clean-target checks, and stopped-API port probe (How steps 1-4). |
| backend/scripts/ops/archive.ts | Created | Pure-Node deterministic `uploads.tar.gz` creation from regular files under `UPLOADS_DIR` plus safe streaming extraction that rejects unsafe paths, links, duplicate/unsupported entries, and truncation (How steps 1-3). |
| backend/scripts/ops/manifest.ts | Created | Manifest format version 1 types, validation, atomic `manifest.json` write, and size/SHA-256 verification of `database.dump` and `uploads.tar.gz` (How steps 2-3). |
| backend/scripts/ops/backup.ts | Created | Backup CLI: maintenance-window check, staged `.partial` backup directory, custom-format `pg_dump`, uploads archive, checksums, manifest, atomic timestamped final directory, and redacted JSON summary (How steps 1-2; AC1, AC3). |
| backend/scripts/ops/restore.ts | Created | Restore CLI: prerequisite/checksum verification, clean database and empty uploads target checks, uploads staging extraction, single-transaction `pg_restore`, row-count verification, atomic uploads promotion, staging cleanup, and backup preservation (How step 3; AC2, AC3). |
| backend/scripts/ops/logs.ts | Created | Log config parsing, application log filename parsing, `LOG_DIR` containment guard, past-day gzip compression, age-based retention deletion, and counts/freed-bytes summary (How step 4; AC4). |
| backend/scripts/ops/rotate-logs.ts | Created | `rotate-logs` CLI wrapper that runs only inside `LOG_DIR`, rejects arguments, and prints the JSON rotation summary without log content (How step 4; AC4). |
| backend/test/ops/jest-e2e.json | Created | Jest e2e configuration for the ops script suites (ts-jest, `env.setup.ts`, 180 s timeout). |
| backend/test/ops/env.setup.ts | Created | Test environment defaults for ops tests (test database URL, temporary uploads/log roots, required secrets). |
| backend/test/ops/backup-restore.e2e-spec.ts | Created | Ops backup/restore tests against local PostgreSQL/PostGIS and temporary directories: running-API refusal, backup contents/manifest/redaction, missing variables/bad credentials/unsafe roots, archive path-escape refusal, checksum mismatch/missing variables/unsafe paths/non-clean targets without data loss, destructive-change restore preserving rows, hashes, categories, asset numbers, soft-deleted rows, and photos, and authenticated photo/asset serving after API restart (How step 6; AC1-AC3). |
| backend/test/ops/logs-rotation.e2e-spec.ts | Created | Log rotation tests for expired matching files only, past-day compression, today's active file retention, ignored non-matching/invalid names, outside-`LOG_DIR` safety, path-escape/config rejection, missing directory refusal, default 90-day CLI behavior, and no log content in output (How step 6; AC4). |
| docs/operations/backup-restore-and-logs.md | Created | Operator runbook covering scope, preconditions, exact commands, maintenance window, backup/checksum verification, restore/rollback/staging cleanup, restore drill and sanitized result, scheduled guidance, log JSON format/naming, rotation/retention rules, POSIX/Windows permissions and restricted access, secret-redaction rules, and the not-a-business-audit-trail statement (How step 5; AC5, AC6). |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a seeded local trial with accounts, categories, active and soft-deleted assets, and stored photos, When the backup script runs with the API stopped, Then a timestamped backup directory contains a database dump, uploads archive, and manifest with checksums, row counts, file count, and sizes, and stdout/stderr contain no database password or secret. | `backup-restore.e2e-spec.ts > creates a timestamped backup directory with dump, uploads archive, checksummed manifest, and no secrets in output` asserts the `geowathiq-backup-<stamp>` directory contains exactly `database.dump`, `manifest.json`, and `uploads.tar.gz`, manifest checksums/sizes/row counts/tool versions match, no `.partial` remains, and stdout/stderr omit database credentials; `> refuses backup while the API is running` asserts the maintenance guard; local drill on demo seed also produced `geowathiq-backup-20261218T092736Z` (465,278-byte dump, 24,277-byte uploads archive, 500 files/89,750 bytes, row counts 50/10/10,100 with 10,000 active + 100 soft-deleted) with no secrets in output. | Pass |
| 2 | Given that backup, When local data is modified or cleared and the restore script runs, Then database rows (including soft-deleted assets and the category in-use relationship), asset numbers, category names, and password hashes match the backup, every archived photo is present in `UPLOADS_DIR`, and an authenticated photo request succeeds after restart. | `backup-restore.e2e-spec.ts > restores active and soft-deleted rows, hashed accounts, categories, and all photos after a destructive change` drops the app schema and clears uploads, restores, compares full snapshots (users including password hashes, categories, assets including asset numbers and `deleted_at`, photos and nested files), verifies sequence-created asset numbers/category RESTRICT deletion/PostGIS functions/migrations, and asserts backup directory unchanged and staging cleaned; `> serves restored photos only to authenticated requests after restarting the API` starts the Nest app, asserts anonymous photo `401`, sign-in `200`, and authenticated active/soft-deleted photo `200` with matching bytes plus asset `200`/soft-deleted `404`; demo-seed drill restored 50/10/10,100 rows and 500 photo files with matching digests, then health `200`, anonymous photo `401`, sign-in `200`, authenticated asset `200`, and authenticated photo `200` with matching bytes. | Pass |
| 3 | Given a required variable is missing, a manifest checksum mismatches, or a backup or restore path escapes its allowed directories, When a script runs, Then it exits non-zero without deleting or overwriting existing data. | `backup-restore.e2e-spec.ts > fails non-zero on missing variables, bad credentials, and unsafe backup roots without creating a backup or leaking secrets` and `> refuses restore on checksum mismatch, missing variables, or unsafe paths without touching existing data or the backup` cover missing `DATABASE_URL`/`UPLOADS_DIR`, unreachable credentials, `BACKUP_ROOT` inside `UPLOADS_DIR`, tampered `uploads.tar.gz`, `UPLOADS_DIR` overlapping backup, non-empty uploads, and non-clean target database, asserting non-zero exit, no overwrite/deletion, and unchanged snapshots/backup; `> rejects archive entries that escape the extraction directory` covers `../`, absolute, backslash, and nested traversal names. | Pass |
| 4 | Given `LOG_DIR` contains rotated log files older than `LOG_RETENTION_DAYS` days and newer or non-matching files, When log rotation runs, Then only expired matching log files are deleted, counts are reported, and no file outside `LOG_DIR` is touched. | `logs-rotation.e2e-spec.ts > deletes only expired matching files inside LOG_DIR, compresses completed days, and reports counts` verifies expired plain/chunk/overflow files deleted, past-day files compressed to valid `.gz`, today's file untouched, invalid/non-matching names/directories ignored, outside file untouched, and counts/bytes reported; `> rotates through the CLI with default 90-day retention and never prints log content` verifies default 90 days and no content in output; `> rejects paths outside LOG_DIR and unsafe log configuration` and missing-directory failure assert non-zero/rejection behavior. | Pass |
| 5 | Given the operations documentation, When read by an operator, Then it specifies backup scope, maintenance stop/start steps, restore drill, log format, retention, restricted permissions, secret-redaction rules, and clarifies logs are technical/security logs rather than a business audit trail. | Reviewed `docs/operations/backup-restore-and-logs.md` sections 1-11 against every listed item: scope includes database, uploads, and retained soft-deleted rows/photos; maintenance window and exact commands; restore preconditions/steps/rollback/cleanup/checksum verification; scheduled backup and log-rotation guidance; JSON log format and size/date naming; rotation/retention/access rules with POSIX and Windows permissions; secret-redaction rules; explicit "Not a business audit trail" section; sanitized demo-seed drill result recorded. | Pass |
| 6 | Given the operations scripts and tests, When the script test suite, type-check, and lint/format checks run, Then all pass and the documented restore drill result is recorded without secrets. | Ops Jest suite: 2 suites, 11 tests passed; `yarn typecheck` passed; `yarn eslint "scripts/ops/**/*.ts" "test/ops/**/*.ts"` passed; `yarn prettier --check "scripts/ops/**/*.ts" "test/ops/**/*.ts"` passed; `yarn lint` passed; `yarn format:check` passed; local demo-seed restore drill passed all checks and its sanitized result is in the ops doc section 6. | Pass |

Commands run: `node --env-file-if-exists=.env --experimental-vm-modules ./node_modules/jest/bin/jest.js --config ./test/ops/jest-e2e.json --runInBand` with `TEST_DATABASE_URL` pointing at `geowathiq_test` -> 2 suites / 11 tests passed; `yarn typecheck` -> passed (`tsc --noEmit`); `yarn eslint "scripts/ops/**/*.ts" "test/ops/**/*.ts"` -> passed; `yarn prettier --check "scripts/ops/**/*.ts" "test/ops/**/*.ts"` -> all matched files formatted; `yarn lint` -> passed; `yarn format:check` -> passed; local restore drill orchestration against seeded demo data in disposable `geowathiq_test` (prepare fresh migrated DB, `seed:demo`, backup, drop app tables/types/sequence + clear uploads, restore, digest comparison, API restart health/sign-in/asset/photo checks) -> all assertions passed and sanitized result recorded in `docs/operations/backup-restore-and-logs.md`. Quality matrix ([TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md)): Schema, migration, or data-access change row (highest scope touched) - changed scope: backend ops scripts that dump/restore PostgreSQL/PostGIS data and uploads plus log rotation, and `backend/test/ops` integration tests; no application schema or migration files changed; during editing ran the affected `test/ops` Jest suite, typecheck, and lint; before `Done` ran the affected backend unit/API and PostgreSQL/PostGIS integration ops suite (2 suites / 11 tests), typecheck, lint, format checks (including explicit coverage of the new scripts), and the documented demo-data restore drill, all pass; checkpoint-level cross-browser E2E/accessibility/performance suites remain for checkpoints.

### Deviations
- **PostgreSQL dump flags.** `pg_dump` runs with `--no-comments` and `--exclude-table-data=public.spatial_ref_sys` in addition to `--no-owner --no-privileges`: on PostgreSQL 19 with PostGIS, the extension-owned `spatial_ref_sys` table was included as table data and `COMMENT ON EXTENSION` failed for the non-owner application role during `pg_restore`; excluding that extension reference-table data and comments lets restore run without superuser privileges. The target database still needs `postgis` and `pg_trgm` installed; this precondition is documented.
- **No package.json scripts added.** `backend/package.json` is outside the task's `Touches`, so the documented commands invoke the ops scripts directly through local `ts-node` and the Jest config explicitly; the existing `lint`/`format:check` globs do not include `scripts/ops`, so verification ran explicit ESLint/Prettier commands on `scripts/ops/**/*.ts` and `test/ops/**/*.ts`.
- **Demo-seed photo re-keying in the drill.** The demo seed stores photo paths as `assets/<asset-id>/<uuid>.<ext>`, while the photo endpoint serves flat `<64-hex>.<ext>` storage keys. The demo-seed drill re-keyed one demo photo to a storage-valid flat key before backup so the authenticated photo endpoint could be exercised; all 500 photo files and row counts remained intact, and the automated ops test covers photo serving independently.
- **Log retention follows the task's age-based acceptance criterion.** `rotate-logs` deletes all matching files older than `LOG_RETENTION_DAYS` and compresses completed past-day files; it does not enforce a fixed file-count cap.

### Follow-ups
- Reconcile [DELIVERY-AND-OPERATIONS](../engineering-plan/DELIVERY-AND-OPERATIONS.md) §6 ("keep 30 files") with TASK-022's age-based retention behavior, or add an approved decision/task if a fixed file-count cap is required; the current runbook documents the age-based rule.
- Add convenient `backend/package.json` scripts (for example `test:ops`, lint/format globs covering `scripts/ops` and `test/ops`) in a task that owns `backend/package.json`, so routine checks include the new ops files.
- Reconcile demo-seed photo paths (`assets/<asset-id>/<uuid>.<ext>`) with the flat storage key contract used by `/api/v1/photos/:key` so seeded demo photos are addressable through the photo endpoint; this is outside TASK-022's scope.
- Scheduled backup/log-rotation automation is documented as cron/Task Scheduler guidance only; no scheduler or service wrapper was added (task scope is local operator scripts and runbook).
