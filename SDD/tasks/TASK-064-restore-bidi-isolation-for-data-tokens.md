# TASK-064: Restore bidi isolation for non-input LTR data tokens

- **Status:** Ready
- **Date:** 2026-12-12
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Fix
- **Depends on:** [TASK-060](TASK-060-reusable-form-controls-and-focus.md), [TASK-061](TASK-061-reusable-file-upload.md)
- **Blocked by:** None
- **Sources:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [DS-018](../design-system/README.md#ds-018), [DS-023](../design-system/README.md#ds-023)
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
