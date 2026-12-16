# TASK-022: Add local backup and restore operations for PostgreSQL and uploads plus log rotation, retention, and restricted-access guidance

- **Status:** Not approved
- **Date:** 2026-12-16
- **Feature:** None (project-wide)
- **Kind:** Build
- **Depends on:** [TASK-004](TASK-004-postgis-typeorm-foundation.md), [TASK-005](TASK-005-initial-schema-entities-and-constraints.md), [TASK-010](TASK-010-bootstrap-and-demo-seeds.md), [TASK-012](TASK-012-photo-storage-backend.md)
- **Blocked by:** Q1 task-planning approval not recorded; dependencies not Done: [TASK-004](TASK-004-postgis-typeorm-foundation.md), [TASK-005](TASK-005-initial-schema-entities-and-constraints.md), [TASK-010](TASK-010-bootstrap-and-demo-seeds.md), [TASK-012](TASK-012-photo-storage-backend.md) (see [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md))
- **Sources:** [PRD-039](../prds/PRD-039-first-release-scope-and-exclusions.md), [PRD-044](../prds/PRD-044-business-audit-and-technical-logging.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [TDR-013](../tdrs/TDR-013-typeorm-migrations.md), [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md), [TDR-017](../tdrs/TDR-017-local-only-deferred-hosting.md), [ARCH-014](../ARCHITECTURE.md#arch-014), [ARCH-027](../ARCHITECTURE.md#arch-027), [ARCH-038](../ARCHITECTURE.md#arch-038), DELIVERY-AND-OPERATIONS, [DB-015](../DATABASE.md#db-015)
- **Touches:** backend/scripts/ops, backend/test/ops, docs/operations/backup-restore-and-logs.md
- **Thread:** None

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

- Q1 task-planning approval not recorded: the 2026-12-16 [Engineering Planning & Technical Specifications approval](../open-questions/APPROVALS-2026-12-16.md) covers the technical design package; it does not approve this task's execution decision, so the task remains `Not approved`.
- Dependencies not Done: [TASK-004](TASK-004-postgis-typeorm-foundation.md), [TASK-005](TASK-005-initial-schema-entities-and-constraints.md), [TASK-010](TASK-010-bootstrap-and-demo-seeds.md), [TASK-012](TASK-012-photo-storage-backend.md) (currently `Not approved`); a task starts only after its dependencies are `Done`.

## Open questions

- Should TASK-022 be executed as planned in the approved Engineering Planning package? : recommended: proceed as planned with option A (see Planning decisions)

## Planning decisions

**Q1:** Should TASK-022 be executed as planned in the approved Engineering Planning package?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned using the approved Engineering Planning package, stack, and scope | ✅ | |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | ✅ |

**Outcome:** Not approved: Not decided yet; recommended option A.

## Spec changes

None
