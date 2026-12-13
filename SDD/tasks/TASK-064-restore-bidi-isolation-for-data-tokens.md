# TASK-064: Restore bidi isolation for non-input LTR data tokens

- **Status:** Done
- **Date:** 2026-12-12
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Fix
- **Depends on:** [TASK-060](TASK-060-reusable-form-controls-and-focus.md), [TASK-061](TASK-061-reusable-file-upload.md)
- **Blocked by:** None
- **Sources:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [DS-018](../design-system/README.md#ds-018), [DS-023](../design-system/README.md#ds-023) (superseded by [DS-031](../design-system/README.md#ds-031))
- **Touches:** `frontend/src/features/assets/components/AssetForm.tsx`, `frontend/src/features/assets/components/AssetsTable.tsx`, `frontend/src/features/assets/components/AssetLocationPicker.tsx`, `frontend/src/features/assets/components/DeleteAssetDialog.tsx`, `frontend/src/features/dashboard/components/dashboard-kpi-cards.tsx`, `frontend/src/features/dashboard/components/count-table.tsx`, `frontend/src/shared/ui/file-upload.tsx`, `frontend/src/features/assets/pages/AssetFormPage.test.tsx`, `frontend/src/features/assets/pages/AssetListPage.test.tsx`, `frontend/src/features/assets/components/AssetLocationPicker.test.tsx`, `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`, `frontend/src/shared/ui/file-upload.test.tsx`
- **Thread:** None
- **Issue:** [#70](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/70)

## What
Non-input LTR data tokens keep `dir="ltr"` in every surface that displays them, so asset numbers, dashboard counts, and file names cannot be reordered by the bidi algorithm in Arabic.

**Out of scope:** editable inputs (they keep following the page direction), number/date formatting, backend behavior, and the formatting-only cleanup in [TASK-065](TASK-065-format-providers-and-file-upload.md).

## Why
[DS-023](../design-system/README.md#ds-023) requires non-input LTR tokens to be bidi-isolated while editable fields follow the page direction. The `dir="ltr"` attributes were replaced by comments in several data-token elements during the direction work in [TASK-060](TASK-060-reusable-form-controls-and-focus.md) and [TASK-061](TASK-061-reusable-file-upload.md), which violates [DS-018](../design-system/README.md#ds-018) and [DS-023](../design-system/README.md#ds-023) and currently makes `AssetFormPage.test.tsx:264` and `AssetListPage.test.tsx:264` fail with `dir === null`. The same regression affects the dashboard KPIs/count table and the file-upload filename.

## How
1. In `AssetForm.tsx`, restore `dir="ltr"` on the read-only asset-number `<dd>`.
2. In `AssetsTable.tsx`, restore `dir="ltr"` on the asset-number `<span>`.
3. In `AssetLocationPicker.tsx`, restore `dir="ltr"` on the nearby-asset number `<span>`.
4. In `DeleteAssetDialog.tsx`, restore `dir="ltr"` on the asset-number `<span>`.
5. In `dashboard-kpi-cards.tsx` and `count-table.tsx`, restore `dir="ltr"` on the numeric count `<span>` elements.
6. In `file-upload.tsx`, restore `dir="ltr"` on the selected-file-name `<p>`.
7. Keep `AssetDetailsPanel.tsx` unchanged as the reference pattern: only non-input data tokens get `dir="ltr"`.
8. Keep the existing assertions in `AssetFormPage.test.tsx` and `AssetListPage.test.tsx`; add direction assertions for the dashboard KPI/count tokens in `DashboardPage.test.tsx`, for the nearby asset number in `AssetLocationPicker.test.tsx`, and a focused `file-upload.test.tsx` case for the selected filename.
9. Run `npm run typecheck`, `npm run lint`, `npm run test`, and `npm run build` in `frontend/`.

## Acceptance criteria
- **Given** Arabic is active, **When** an asset number renders in the asset form, asset table, delete dialog, or nearby warning, **Then** its token element has `dir="ltr"`.
- **Given** Arabic is active, **When** dashboard KPI and count-table values render, **Then** their numeric token elements have `dir="ltr"`.
- **Given** a file is selected, **When** its filename renders in the upload field, **Then** the filename element has `dir="ltr"`.
- **Given** the original failing tests, **When** `vitest run` executes, **Then** `AssetFormPage.test.tsx` and `AssetListPage.test.tsx` pass with the direction assertions.
- **Given** the frontend, **When** `npm run typecheck`, `npm run lint`, `npm run test`, and `npm run build` execute, **Then** they pass.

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
| frontend/src/features/assets/components/AssetForm.tsx | Modified | Restored `dir="ltr"` on the read-only asset-number token (How step 1) |
| frontend/src/features/assets/components/AssetsTable.tsx | Modified | Restored `dir="ltr"` on the asset-number token (How step 2) |
| frontend/src/features/assets/components/AssetLocationPicker.tsx | Modified | Restored `dir="ltr"` on the nearby asset-number token (How step 3) |
| frontend/src/features/assets/components/DeleteAssetDialog.tsx | Modified | Restored `dir="ltr"` on the delete-dialog asset-number token (How step 4) |
| frontend/src/features/dashboard/components/dashboard-kpi-cards.tsx | Modified | Restored `dir="ltr"` on KPI numeric tokens (How step 5) |
| frontend/src/features/dashboard/components/count-table.tsx | Modified | Restored `dir="ltr"` on count-table numeric tokens (How step 5) |
| frontend/src/shared/ui/file-upload.tsx | Modified | Restored `dir="ltr"` on the selected filename token (How step 6) |
| frontend/src/features/assets/components/AssetLocationPicker.test.tsx | Modified | Added nearby asset-number direction assertion (How step 8) |
| frontend/src/features/dashboard/pages/DashboardPage.test.tsx | Modified | Added KPI and count-table direction assertions (How step 8) |
| frontend/src/features/assets/pages/AssetListPage.test.tsx | Modified | Added delete-dialog asset-number direction assertion; kept the existing list assertion (How step 8) |
| frontend/src/shared/ui/file-upload.test.tsx | Created | Focused selected-filename direction regression test (How step 8) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Asset number renders with `dir="ltr"` in the form, table, delete dialog, or nearby warning | `AssetFormPage.test.tsx`, `AssetListPage.test.tsx`, `AssetLocationPicker.test.tsx` | Pass |
| 2 | Dashboard KPI and count-table numeric tokens render with `dir="ltr"` | `DashboardPage.test.tsx` | Pass |
| 3 | Selected filename renders with `dir="ltr"` in the upload field | `file-upload.test.tsx` | Pass |
| 4 | Original failing tests pass with the direction assertions | `vitest run` on the five affected test files: 34 passed | Pass |
| 5 | Frontend typecheck, lint, test, and build pass | `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build` | Pass |

Commands run: `npm run test -- src/features/assets/pages/AssetFormPage.test.tsx src/features/assets/pages/AssetListPage.test.tsx src/features/assets/components/AssetLocationPicker.test.tsx src/features/dashboard/pages/DashboardPage.test.tsx src/shared/ui/file-upload.test.tsx` : 34 passed; `npm run test -- src/features/assets/pages/AssetListPage.test.tsx` : 11 passed; `npm run typecheck` : passed; `npm run lint` : passed; `npm run test` : 16 files / 97 tests passed; `npm run build` : passed with the pre-existing >500 kB chunk warning; `npm run format:check` : still fails only on `providers.tsx` and `file-upload.tsx`, both assigned to [TASK-065](TASK-065-format-providers-and-file-upload.md).

### Deviations
- Added the delete-dialog direction assertion to the existing `AssetListPage` delete test (beyond the tests named in How step 8) so the delete-dialog acceptance criterion is verified directly; the file is already in `Touches`.

### Follow-ups
- None.
