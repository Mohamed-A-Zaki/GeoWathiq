# TASK-074: Restore the bidi isolation and formatting reverted by the LTR-removal commit

- **Status:** Done
- **Date:** 2026-12-13
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Fix
- **Depends on:** [TASK-064](TASK-064-restore-bidi-isolation-for-data-tokens.md), [TASK-065](TASK-065-format-providers-and-file-upload.md)
- **Blocked by:** None
- **Sources:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [DS-018](../design-system/README.md#ds-018), [DS-023](../design-system/README.md#ds-023) (superseded by [DS-031](../design-system/README.md#ds-031)), [TDR-021](../tdrs/TDR-021-lint-format-eslint-prettier.md)
- **Touches:** `frontend/src/features/assets/components/AssetForm.tsx`, `frontend/src/features/assets/components/AssetsTable.tsx`, `frontend/src/features/assets/components/AssetLocationPicker.tsx`, `frontend/src/features/assets/components/DeleteAssetDialog.tsx`, `frontend/src/features/dashboard/components/dashboard-kpi-cards.tsx`, `frontend/src/features/dashboard/components/count-table.tsx`, `frontend/src/shared/ui/file-upload.tsx`, `frontend/src/shared/lib/api/client.ts`
- **Thread:** None
- **Issue:** [#80](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/80)

## What
Non-input LTR data tokens regain `dir="ltr"` on every surface, and the eight affected frontend files are Prettier-formatted, restoring the frontend baseline that [TASK-069](TASK-069-shared-list-pagination.md) needs.

**Out of scope:** editable inputs (they keep following the page direction), behavior changes, new formatting rules, and the pagination work in [TASK-069](TASK-069-shared-list-pagination.md) through [TASK-073](TASK-073-users-list-pagination-e2e.md).

## Why
Commit `66a6013` ("Remove forced LTR direction from data tokens") removed the `dir="ltr"` attributes that [TASK-064](TASK-064-restore-bidi-isolation-for-data-tokens.md) restored and left the [TASK-065](TASK-065-format-providers-and-file-upload.md) formatting gate red. [DS-018](../design-system/README.md#ds-018) and [DS-023](../design-system/README.md#ds-023) require non-input LTR data tokens to stay isolated, so the current code makes six tests fail and `format:check` fail on eight files. This blocks [TASK-069](TASK-069-shared-list-pagination.md), whose acceptance criteria require a green test and formatting baseline.

## How
1. Restore `dir="ltr"` exactly as [TASK-064](TASK-064-restore-bidi-isolation-for-data-tokens.md) did: the read-only asset-number `<dd>` in `AssetForm.tsx`, the asset-number `<span>` in `AssetsTable.tsx`, the nearby asset-number `<span>` in `AssetLocationPicker.tsx`, the delete-dialog asset-number `<span>` in `DeleteAssetDialog.tsx`, the numeric `<span>` elements in `dashboard-kpi-cards.tsx` and `count-table.tsx`, and the selected-filename `<p>` in `file-upload.tsx`.
2. Keep the existing direction assertions in the five test files; they encode the approved [DS-018](../design-system/README.md#ds-018) behavior and must pass unchanged.
3. Run Prettier with write mode on the eight files listed in Touches, including `frontend/src/shared/lib/api/client.ts`, so `format:check` passes without touching unrelated files.
4. Run `yarn typecheck`, `yarn lint`, `yarn test`, and `yarn format:check` in `frontend/`; the test count must stay at 100 and all must pass.
5. Run `yarn build` in `frontend/` and record the pre-existing chunk-size warning if it appears.

## Acceptance criteria
- **Given** Arabic is active, **When** an asset number renders in the asset form, asset table, delete dialog, or nearby warning, **Then** its token element has `dir="ltr"`.
- **Given** Arabic is active, **When** dashboard KPI and count-table values render, **Then** their numeric token elements have `dir="ltr"`.
- **Given** a file is selected, **When** its filename renders in the upload field, **Then** the filename element has `dir="ltr"`.
- **Given** the six currently failing tests, **When** the full frontend suite runs, **Then** all 100 tests pass with the same test count.
- **Given** the frontend, **When** `yarn typecheck`, `yarn lint`, and `yarn format:check` run, **Then** all three pass.
- **Given** the restored baseline, **When** [TASK-069](TASK-069-shared-list-pagination.md) starts, **Then** the test and formatting gates are green.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Fully determined by the Approved specs and the regression of [TASK-064](TASK-064-restore-bidi-isolation-for-data-tokens.md) and [TASK-065](TASK-065-format-providers-and-file-upload.md); no options were offered.

## Spec changes
None.

## Implementation record

- **Started:** 2026-12-13
- **Finished:** 2026-12-13
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/features/assets/components/AssetForm.tsx | Modified | Restored `dir="ltr"` on the read-only asset-number token (How step 1) and formatted it |
| frontend/src/features/assets/components/AssetsTable.tsx | Modified | Restored `dir="ltr"` on the asset-number token (How step 1) and formatted it |
| frontend/src/features/assets/components/AssetLocationPicker.tsx | Modified | Restored `dir="ltr"` on the nearby asset-number token (How step 1) and formatted it |
| frontend/src/features/assets/components/DeleteAssetDialog.tsx | Modified | Restored `dir="ltr"` on the delete-dialog asset-number token (How step 1) and formatted it |
| frontend/src/features/dashboard/components/dashboard-kpi-cards.tsx | Modified | Restored `dir="ltr"` on KPI numeric tokens (How step 1) and formatted it |
| frontend/src/features/dashboard/components/count-table.tsx | Modified | Restored `dir="ltr"` on count-table numeric tokens (How step 1) and formatted it |
| frontend/src/shared/ui/file-upload.tsx | Modified | Restored `dir="ltr"` on the selected filename token (How step 1) and formatted it |
| frontend/src/shared/lib/api/client.ts | Modified | Prettier formatting only (How step 3) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Asset number renders with `dir="ltr"` in the form, table, delete dialog, or nearby warning | `AssetFormPage.test.tsx`, `AssetListPage.test.tsx`, `AssetLocationPicker.test.tsx` | Pass |
| 2 | Dashboard KPI and count-table numeric tokens render with `dir="ltr"` | `DashboardPage.test.tsx` | Pass |
| 3 | Selected filename renders with `dir="ltr"` in the upload field | `file-upload.test.tsx` | Pass |
| 4 | Six previously failing tests pass; full suite keeps the same count | `yarn test`: 17 files / 100 tests passed | Pass |
| 5 | Frontend typecheck, lint, and format check pass | `yarn typecheck`, `yarn lint`, `yarn format:check`: all passed | Pass |
| 6 | The restored baseline lets [TASK-069](TASK-069-shared-list-pagination.md) start | Test and formatting gates are green | Pass |

Commands run: `yarn test`: 17 files / 100 tests passed; `yarn typecheck`: passed; `yarn lint`: passed; `yarn format:check`: passed; `yarn build`: passed with the pre-existing >500 kB chunk-size warning.

### Deviations
- None.

### Follow-ups
- None.
