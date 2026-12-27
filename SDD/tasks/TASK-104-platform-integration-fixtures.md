# TASK-104: Align platform integration fixtures with current API contracts

- **Status:** Done
- **Date:** 2026-12-27
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Fix
- **Depends on:** [TASK-001](TASK-001-backend-app-foundation-and-security.md), [TASK-004](TASK-004-postgis-typeorm-foundation.md)
- **Blocked by:** None
- **Sources:** [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [ARCH-019](../ARCHITECTURE.md#arch-019), [ARCH-027](../ARCHITECTURE.md#arch-027)
- **Touches:** backend/test/app.e2e-spec.ts, backend/test/common/foundation-api.e2e-spec.ts, backend/test/common/config-fail-fast.e2e-spec.ts
- **Thread:** None
- **Issue:** [#211](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/211)

## What

Align platform integration fixtures with current API contracts.

**Out of scope:** Other baseline failures, business rule changes and the [TASK-098](TASK-098-assistant-action-eligibility.md) refactor.

## Why

The platform suite expects the old health envelope and reports validation failures. The foundation suite assumes two allowed origins without arranging both.

## How

1. Set the approved origin fixture explicitly and restore it. Verify the current health and validation responses against the approved contract. Check fail-fast with a current build and isolated child configuration.

## Acceptance criteria

- **Given** the existing contract, **When** the main scenario runs, **Then** health and validation assertions exercise the documented envelopes.
- **Given** the existing contract, **When** the regression case runs, **Then** allowed and rejected origins are both verified.
- **Given** the existing contract, **When** verification finishes, **Then** startup exits on missing configuration without leaking secrets.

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
- Files: backend/test/app.e2e-spec.ts now checks the database health field and structured VALIDATION_FAILED details for invalid and unknown fields using ApiErrorBody. Both this suite and backend/test/common/foundation-api.e2e-spec.ts set their own allowed origins and restore the environment on teardown.
- Verification: reproduced four failures after a clean backend build. With an unrelated external origin, the shared E2E runner passed all 31 platform, foundation and startup checks against disposable PostgreSQL. The dedicated common runner passed 31 checks including log tests. These runs overlap. Backend type checking, ESLint and Prettier for the edited files passed.
- Deviations: no change to config-fail-fast.e2e-spec.ts because startup checks passed with the rebuilt application and existing isolated child environment. No production changes.
- Follow-ups: [TASK-105](TASK-105-backup-restore-integration.md) and full regression verification before resuming [TASK-098](TASK-098-assistant-action-eligibility.md).
