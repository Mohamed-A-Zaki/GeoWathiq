# TASK-065: Format the reviewed providers and file-upload files

- **Status:** Done
- **Date:** 2026-12-12
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Fix
- **Depends on:** [TASK-064](TASK-064-restore-bidi-isolation-for-data-tokens.md)
- **Blocked by:** None
- **Sources:** [TDR-021](../tdrs/TDR-021-lint-format-eslint-prettier.md)
- **Touches:** `frontend/src/app/providers.tsx`, `frontend/src/shared/ui/file-upload.tsx`, `frontend/src/features/assets/pages/AssetListPage.test.tsx`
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

## Implementation record

- **Started:** 2026-12-12
- **Finished:** 2026-12-12
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/app/providers.tsx | Modified | Applied Prettier formatting only (How step 1) |
| frontend/src/shared/ui/file-upload.tsx | Modified | Applied Prettier formatting only; the `dir="ltr"` restoration is from [TASK-064](TASK-064-restore-bidi-isolation-for-data-tokens.md) (How step 1) |
| frontend/src/features/assets/pages/AssetListPage.test.tsx | Modified | Collapsed the [TASK-064](TASK-064-restore-bidi-isolation-for-data-tokens.md) direction assertion to Prettier style so the repository-wide check passes; added to Touches |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | `npm run format:check` passes for the frontend | `npm run format:check` | Pass |
| 2 | The task diff contains only formatting changes | Inspected `git diff`; only line wrapping/collapsing, no logic or behavior changes | Pass |
| 3 | Frontend typecheck, lint, test, and build pass | `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build` | Pass |
| 4 | Test count is unchanged | `npm run test`: 16 files / 97 tests before and after | Pass |

Commands run: `node node_modules/prettier/bin/prettier.cjs --write src/app/providers.tsx src/shared/ui/file-upload.tsx` : both formatted; `node node_modules/prettier/bin/prettier.cjs --write src/features/assets/pages/AssetListPage.test.tsx` : assertion collapsed; `npm run format:check` : passed; `npm run typecheck` : passed; `npm run lint` : passed; `npm run test` : 16 files / 97 tests passed; `npm run build` : passed with the pre-existing >500 kB chunk warning.

### Deviations
- The first `format:check` after formatting the two planned files failed on `AssetListPage.test.tsx` because the [TASK-064](TASK-064-restore-bidi-isolation-for-data-tokens.md) assertion was written multi-line and Prettier wanted one line. Formatted that test assertion (formatting only) and added the file to `Touches` so the acceptance criterion `format:check` exits successfully.

### Follow-ups
- None.
