# TASK-101: Isolate frontend tests from workstation settings

- **Status:** Done
- **Date:** 2026-12-27
- **Feature:** None (project-wide)
- **Kind:** Fix
- **Depends on:** [TASK-028](TASK-028-vite-dev-api-proxy.md), [TASK-034](TASK-034-map-foundation-visual-parity.md)
- **Blocked by:** None
- **Sources:** [TDR-002](../tdrs/TDR-002-react-vite-spa.md), [ARCH-027](../ARCHITECTURE.md#arch-027), [ARCH-043](../ARCHITECTURE.md#arch-043)
- **Touches:** frontend/src/shared/config/env.test.ts, frontend/src/features/map/lib/markers.test.ts
- **Thread:** None
- **Issue:** [#208](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/208)

## What

Isolate frontend tests from workstation settings.

**Out of scope:** Other baseline failures, business rule changes and the [TASK-098](TASK-098-assistant-action-eligibility.md) refactor.

## Why

A local Vite API override changes the default-value assertion. Windows line endings also break exact multiline CSS assertions.

## How

1. Stub the three public environment values before importing configuration in the default test and restore them afterwards. Normalize CRLF to LF at the CSS fixture read boundary without changing expected declarations.

## Acceptance criteria

- **Given** the existing contract, **When** the main scenario runs, **Then** the default test exercises actual fallback values even with local overrides.
- **Given** the existing contract, **When** the regression case runs, **Then** all map declarations are checked on Windows and LF checkouts.
- **Given** the existing contract, **When** verification finishes, **Then** typecheck and lint pass and no runtime files change.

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
- Files: frontend/src/shared/config/env.test.ts isolates the default import with temporary Vitest environment stubs and restores the environment and module cache. frontend/src/features/map/lib/markers.test.ts normalizes CRLF in both CSS fixture reads. Production configuration and CSS unchanged.
- Verification: all 16 targeted tests passed with three explicit Vite overrides. All 57 literal map assertions matched after normalization. Frontend typecheck and lint passed. With four workers, the full frontend suite improved from 838 to 842 passing out of 844. Only the two [TASK-102](TASK-102-restore-password-reset-notice.md) tests failed.
- Deviations: the default-worker run also failed router sign-in and assistant chat deletion (840 passed). Neither reproduced with four workers. No assertions were removed.
- Follow-ups: restore the notice in [TASK-102](TASK-102-restore-password-reset-notice.md). Monitor the two intermittent failures.
