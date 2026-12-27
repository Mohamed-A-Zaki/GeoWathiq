# TASK-103: Reset migration and seed fixtures after assistant tests

- **Status:** Done
- **Date:** 2026-12-27
- **Feature:** None (project-wide)
- **Kind:** Fix
- **Depends on:** [TASK-005](TASK-005-initial-schema-entities-and-constraints.md), [TASK-010](TASK-010-bootstrap-and-demo-seeds.md), [TASK-060](TASK-060-assistant-schema-migration-and-entities.md)
- **Blocked by:** None
- **Sources:** [TDR-013](../tdrs/TDR-013-typeorm-migrations.md), [ARCH-012](../ARCHITECTURE.md#arch-012), [DB-019](../DATABASE.md#db-019), [DB-020](../DATABASE.md#db-020), [DB-021](../DATABASE.md#db-021), [DB-022](../DATABASE.md#db-022)
- **Touches:** backend/test/database/migrations/initial-schema.e2e-spec.ts, backend/test/seeds/helpers/seed-test-database.ts, backend/test/seeds/bootstrap-and-demo-seeds.e2e-spec.ts
- **Thread:** None
- **Issue:** [#210](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/210)

## What

Reset migration and seed fixtures after assistant tests.

**Out of scope:** Other baseline failures, business rule changes and the [TASK-098](TASK-098-assistant-action-eligibility.md) refactor.

## Why

The legacy fixture cleanup leaves assistant types after dropping migration history. Subsequent migration runs collide with existing types.

## How

1. Use the existing disposable test database safeguards. Reset assistant objects in dependency order and verify initial and current migration expectations separately. Exercise both suites after assistant migrations.

## Acceptance criteria

- **Given** the existing contract, **When** the main scenario runs, **Then** fresh migration and seed tests pass.
- **Given** the existing contract, **When** the regression case runs, **Then** repeated runs after assistant setup leave no stale schema objects.
- **Given** the existing contract, **When** verification finishes, **Then** revert and seed assertions still verify data integrity without touching application data.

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
- Files: backend/test/database/migrations/initial-schema.e2e-spec.ts and backend/test/seeds/helpers/seed-test-database.ts now clear the four assistant tables and three enum types in the disposable fixture. backend/test/seeds/bootstrap-and-demo-seeds.e2e-spec.ts truncates the referencing tables alongside users and reuses the dedicated seed timeout when run by the shared E2E runner.
- Verification: on an isolated PostgreSQL 19 instance with PostGIS, applied both migrations and removed migration history. Reproduced the assistant_message_kind collision before the fix. Afterward test:database passed 26/26 with missing history and 26/26 with intact history following seeds. test:seeds passed 17/17 twice in succession. Shared test:e2e with assistant schema, initial schema and seed suites passed 39/39 after resolving 13 five-second timeout failures. Backend typecheck, ESLint and Prettier checks for the changed paths passed. Test instances were stopped and removed. Application data and production migrations were unchanged.
- Deviations: used the existing 180-second seed configuration within the suite after the shared runner exposed a shorter default. No global timeout or assertion changes.
- Follow-ups: [TASK-104](TASK-104-platform-integration-fixtures.md) and [TASK-105](TASK-105-backup-restore-integration.md) remain before full baseline verification.
