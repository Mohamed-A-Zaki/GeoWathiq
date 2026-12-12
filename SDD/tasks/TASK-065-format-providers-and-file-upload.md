# TASK-065: Format the reviewed providers and file-upload files

- **Status:** Ready
- **Date:** 2026-12-12
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Fix
- **Depends on:** [TASK-064](TASK-064-restore-bidi-isolation-for-data-tokens.md)
- **Blocked by:** None
- **Sources:** [TDR-021](../tdrs/TDR-021-lint-format-eslint-prettier.md)
- **Touches:** `frontend/src/app/providers.tsx`, `frontend/src/shared/ui/file-upload.tsx`
- **Thread:** None
- **Issue:** [#71](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/71)

## What
`providers.tsx` and `file-upload.tsx` conform to the project Prettier configuration, so the frontend formatting check passes.

**Out of scope:** behavior changes, code structure, tests, and the bidi-isolation fix in [TASK-064](TASK-064-restore-bidi-isolation-for-data-tokens.md).

## Why
`npm run format:check` reports `src/app/providers.tsx` and `src/shared/ui/file-upload.tsx`, so the formatting gate defined by [TDR-021](../tdrs/TDR-021-lint-format-eslint-prettier.md) fails even though typecheck, lint, tests, and build pass. The files were last changed by [TASK-057](TASK-057-select-menu-placement-direction.md) and [TASK-061](TASK-061-reusable-file-upload.md).

## How
1. From `frontend/`, run `node node_modules/prettier/bin/prettier.cjs --write src/app/providers.tsx src/shared/ui/file-upload.tsx`.
2. Inspect the diff and keep only whitespace/formatting changes.
3. Run `npm run format:check`, `npm run typecheck`, `npm run lint`, `npm run test`, and `npm run build` in `frontend/`.

## Acceptance criteria
- **Given** the frontend, **When** `npm run format:check` executes, **Then** both files pass and the command exits successfully.
- **Given** the diff for this task, **When** it is reviewed, **Then** it contains only formatting changes and no behavior change.
- **Given** the frontend after formatting, **When** `npm run typecheck`, `npm run lint`, `npm run test`, and `npm run build` execute, **Then** they pass.
- **Given** the test suite before and after this task, **When** `npm run test` runs, **Then** the test count is unchanged.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Fully determined by the Approved specs and the review finding; no options were offered.

## Spec changes
None.
