# TASK-105: Make backup and restore integration checks reliable

- **Status:** Done
- **Date:** 2026-12-27
- **Feature:** None (project-wide)
- **Kind:** Fix
- **Depends on:** [TASK-022](TASK-022-backup-restore-and-log-operations.md), [TASK-054](TASK-054-demo-photo-storage-flat-keys.md)
- **Blocked by:** None
- **Sources:** [PRD-044](../prds/PRD-044-business-audit-and-technical-logging.md), [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md), [ARCH-038](../ARCHITECTURE.md#arch-038)
- **Touches:** backend/test/ops/backup-restore.e2e-spec.ts
- **Thread:** None
- **Issue:** [#212](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/212)

## What

Make backup and restore integration checks reliable.

**Out of scope:** Other baseline failures, business rule changes and the [TASK-098](TASK-098-assistant-action-eligibility.md) refactor.

## Why

Backup checks timed out and restore verification failed during the baseline run. A failed recovery check prevents validating the refactor baseline.

## How

1. Reproduce on an isolated disposable database with PostgreSQL utilities available. Check subprocess completion and teardown, isolate fixture paths and use bounded operation timeouts. Preserve all integrity and refusal assertions.

## Acceptance criteria

- **Given** the existing contract, **When** the main scenario runs, **Then** a valid backup restores rows and photos.
- **Given** the existing contract, **When** the regression case runs, **Then** corrupt or unsafe input leaves existing data untouched.
- **Given** the existing contract, **When** verification finishes, **Then** authenticated photo access after restart and cleanup both pass.

## Blockers

None

## Open questions

None

## Planning decisions

Project owner, 2026-12-27, written project chat: "A" (confirm all fixes and continue refactoring). This task follows the existing approved contracts and the observed baseline failures.

## Spec changes

None

## Implementation record

- Started and finished: 2026-12-27. Result: Done.
- Files: backend/test/ops/backup-restore.e2e-spec.ts. Reused the current migration fixture and the ops suite timeout. Included assistant tables and types in the simulated loss, checked restored tables and migration history, isolated the restarted API environment and verified both real photo streams closed before teardown.
- Verification: reproduced three five-second timeouts. All seven backup tests then passed on disposable PostgreSQL 19 with PostGIS, including invalid checksums and paths, data integrity, authenticated photos and cleanup. First full run passed all 289 assertions but failed one suite on a file descriptor collected after photo delivery. After waiting for stream closure the full backend command exited 0 with 24/24 suites and 289/289 tests. All 145 backend unit tests passed. Backend typecheck, lint and changed-file formatting passed. Temporary database instances were removed.
- Deviations: extended the test to observe stream closure after the full run exposed the cleanup failure. No production changes.
- Follow-ups: the [TASK-098](TASK-098-assistant-action-eligibility.md) backend integration blocker is cleared.
