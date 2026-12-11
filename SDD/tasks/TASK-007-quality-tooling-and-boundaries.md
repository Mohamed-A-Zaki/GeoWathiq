# TASK-007: Both apps enforce lint, formatting, type checking, and import boundaries

- **Status:** Ready
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-001](TASK-001-normalize-layout-and-nestjs.md)
- **Blocked by:** None
- **Sources:** [TDR-021](../tdrs/TDR-021-lint-format-eslint-prettier.md), [ARCH-007](../ARCHITECTURE.md#arch-007), [ARCH-026](../ARCHITECTURE.md#arch-026), [ARCH-034](../ARCHITECTURE.md#arch-034)
- **Touches:** `backend/eslint.config.mjs`, `backend/.prettierrc`, `backend/package.json`, `backend/tsconfig.json`, `frontend/eslint.config.js`, `frontend/.prettierrc`, `frontend/package.json`, `frontend/tsconfig*.json`
- **Thread:** quality-tooling
- **Issue:** [#11](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/11)

## What
Each app has one command set for linting, formatting, type checking, and failing on forbidden cross-layer imports.

**Out of scope:** the unit and browser test runners ([TASK-018](TASK-018-test-foundations-and-auth-smoke.md)) and any source behavior change.

## Why
[TDR-021](../tdrs/TDR-021-lint-format-eslint-prettier.md) chose ESLint and Prettier, and [ARCH-034](../ARCHITECTURE.md#arch-034) requires import boundaries to be enforced rather than reviewed by memory. Without this task the layer rules in [ARCH-007](../ARCHITECTURE.md#arch-007) and [ARCH-008](../ARCHITECTURE.md#arch-008) are not checked.

## How
1. Add a shared Prettier configuration to each app (same print width, single quotes, trailing commas) and `format`/`format:check` scripts.
2. Keep ESLint flat config per app; enable TypeScript, React hooks, and the existing recommended rules; add `lint` and `lint:fix` scripts.
3. Add `typecheck` scripts running `tsc --noEmit` (backend) and `tsc -b --noEmit` (frontend), and make `build` depend on type checking where the scaffold allows it.
4. Configure `eslint-plugin-boundaries` (or `import/no-restricted-paths`) for the frontend matrix app → features → shared/ui → shared/core/styles, and for the backend rule that a module imports another module only through its service/public entry; block `shared` → features and features → `app`.
5. Prove the rule fires with one intentionally forbidden import, record the error, then remove the probe.

## Acceptance criteria
- **Given** the current source, **When** `yarn lint`, `yarn format:check`, and `yarn typecheck` run in both apps, **Then** all pass.
- **Given** a file in `frontend/src/shared/` importing `frontend/src/features/assets`, **When** lint runs, **Then** it fails with an import-boundary error.
- **Given** a feature importing `frontend/src/app/router.tsx`, **When** lint runs, **Then** it fails with an import-boundary error.
- **Given** a backend module importing another module's entity directly, **When** lint runs, **Then** the configured boundary rule reports it.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered.

## Spec changes
None.
