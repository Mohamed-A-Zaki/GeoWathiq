# TASK-089: Remove forced LTR direction from data tokens and map

- **Status:** Done
- **Date:** 2026-12-13
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Fix
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [DS-018](../design-system/README.md#ds-018), [DS-031](../design-system/README.md#ds-031)
- **Touches:** `frontend/src/features/assets/components/AssetForm.tsx`, `frontend/src/features/assets/components/AssetsTable.tsx`, `frontend/src/features/assets/components/AssetLocationPicker.tsx`, `frontend/src/features/assets/components/DeleteAssetDialog.tsx`, `frontend/src/features/dashboard/components/dashboard-kpi-cards.tsx`, `frontend/src/features/dashboard/components/count-table.tsx`, `frontend/src/shared/ui/file-upload.tsx`, `frontend/src/features/map/components/MapView.tsx`, `frontend/src/features/map/components/AssetDetailsPanel.tsx`, `frontend/src/shared/i18n/formatters.ts`, `frontend/src/features/assets/pages/AssetFormPage.test.tsx`, `frontend/src/features/assets/pages/AssetListPage.test.tsx`, `frontend/src/features/assets/components/AssetLocationPicker.test.tsx`, `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`, `frontend/src/shared/ui/file-upload.test.tsx`, `frontend/src/features/map/pages/MapPage.test.tsx`
- **Thread:** None
- **Issue:** [#95](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/95)

## What
Every read-only text, data token, and the map container renders in the page direction, with no hard-coded `dir="ltr"` left in the UI.

**Out of scope:** the language switch and the Radix `DirectionProvider` that set `rtl`/`ltr` from the active locale ([PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md)), editable inputs (they already follow the page direction), number/date formatting, backend behavior, and the historical restoration tasks [TASK-064](TASK-064-restore-bidi-isolation-for-data-tokens.md) and [TASK-074](TASK-074-restore-bidi-isolation-and-formatting.md).

## Why
[DS-031](../design-system/README.md#ds-031) supersedes [DS-023](../design-system/README.md#ds-023): text, data, and map content must follow the page direction and no element may hard-code `dir="ltr"`. The current code still carries the forced LTR attributes and direction assertions that [TASK-064](TASK-064-restore-bidi-isolation-for-data-tokens.md) and [TASK-074](TASK-074-restore-bidi-isolation-and-formatting.md) restored, so the UI contradicts the Approved decision; `check` also reports [DS-031](../design-system/README.md#ds-031) as uncovered by any task.

## How
1. In `frontend/src/features/assets/components/AssetForm.tsx`, remove `dir="ltr"` from the read-only asset-number `<dd>`.
2. In `frontend/src/features/assets/components/AssetsTable.tsx`, remove `dir="ltr"` from the asset-number `<span>`.
3. In `frontend/src/features/assets/components/AssetLocationPicker.tsx`, remove `dir="ltr"` from the nearby-asset number `<span>`.
4. In `frontend/src/features/assets/components/DeleteAssetDialog.tsx`, remove `dir="ltr"` from the asset-number `<span>`.
5. In `frontend/src/features/dashboard/components/dashboard-kpi-cards.tsx` and `frontend/src/features/dashboard/components/count-table.tsx`, remove `dir="ltr"` from the numeric `<span>` elements.
6. In `frontend/src/shared/ui/file-upload.tsx`, remove `dir="ltr"` from the selected-filename `<p>`.
7. In `frontend/src/features/map/components/MapView.tsx`, remove `container.setAttribute('dir', 'ltr')` and update the comment so it no longer claims the container is forced LTR.
8. In `frontend/src/features/map/components/AssetDetailsPanel.tsx`, remove the unused `ltr` prop and the conditional `dir` from `DetailField`.
9. In `frontend/src/shared/i18n/formatters.ts`, update the `toWesternDigits` comment so it no longer says the caller renders an isolated LTR token.
10. In the six test files, replace every `toHaveAttribute('dir', 'ltr')` assertion on these elements with `not.toHaveAttribute('dir')`, and rename the file-upload test to describe page-direction inheritance.
11. Run `yarn typecheck`, `yarn lint`, `yarn format:check`, and `yarn test` in `frontend/`.

## Acceptance criteria
- **Given** Arabic is active, **When** an asset number renders in the form, table, nearby list, or delete dialog, **Then** its element has no `dir` attribute and inherits `rtl`.
- **Given** Arabic is active, **When** a dashboard KPI or count-table value renders, **Then** its element has no `dir` attribute and inherits `rtl`.
- **Given** a file is selected, **When** its filename renders in the upload field, **Then** the filename element has no `dir` attribute and inherits `rtl`.
- **Given** Arabic is active, **When** the map renders, **Then** its container has no `dir` attribute and the document stays `dir="rtl"`.
- **Given** English is active, **When** the same elements render, **Then** they inherit `ltr` and no element hard-codes a direction.
- **Given** the change is complete, **When** type check, lint, format check, and tests run in `frontend/`, **Then** all pass and the language-switch direction behavior is unchanged.

## Blockers
- None.

## Open questions
- None.

## Planning decisions

**Q1:** Which hard-coded LTR usages are removed?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Remove every hard-coded `dir="ltr"` (asset numbers, dashboard counts, selected file name, map container) while the language switch still sets `rtl`/`ltr` on `<html>` | ✅ | ✅ |
| B | Remove it from data tokens only and keep the map container LTR | | |
| C | Remove all direction values including the language switch | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen.

## Spec changes
[DS-031](../design-system/README.md#ds-031) (new) supersedes [DS-023](../design-system/README.md#ds-023): no hard-coded `dir="ltr"`; text, data, and map content follow the page direction. This reverses the bidi-isolation behavior restored by [TASK-064](TASK-064-restore-bidi-isolation-for-data-tokens.md) and [TASK-074](TASK-074-restore-bidi-isolation-and-formatting.md), which stay Done as history.

## Implementation record

- **Implemented:** 2026-12-13.
- **Code:** removed `dir="ltr"` from the asset-number `<dd>` in `AssetForm.tsx`, and from the asset-number `<span>` elements in `AssetsTable.tsx`, `AssetLocationPicker.tsx`, `DeleteAssetDialog.tsx`, and `AssetDetailsPanel.tsx` (also dropped the now-unused `ltr` prop and conditional `dir`); removed it from the KPI and count-table numeric `<span>` elements; removed it from the selected-filename `<p>` in `file-upload.tsx`; removed `container.setAttribute('dir', 'ltr')` and corrected the comment in `MapView.tsx`; corrected the `toWesternDigits` comment in `formatters.ts`.
- **Tests:** updated `AssetFormPage.test.tsx`, `AssetListPage.test.tsx`, `AssetLocationPicker.test.tsx`, `DashboardPage.test.tsx`, `file-upload.test.tsx`, and `MapPage.test.tsx` to assert `not.toHaveAttribute('dir')` and renamed the file-upload test to describe page-direction inheritance.
- **Left unchanged (out of scope):** the locale-driven `rtl`/`ltr` switch (`providers.tsx`, `i18n/index.ts`, `AppShell.tsx`, `language-switch.tsx`, `UsersTable.tsx`), editable inputs, and number/date formatting.
- **Verification (in `frontend/`):** `yarn typecheck` passed; `yarn lint` passed; `yarn format:check` passed; `yarn test` passed (21 files, 143 tests).
- **Acceptance:** every listed element now inherits the page direction and has no `dir` attribute; the map container follows the document direction; the language switch still sets `rtl`/`ltr` on `<html>`.
