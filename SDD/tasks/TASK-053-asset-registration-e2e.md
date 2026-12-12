# TASK-053: Browser e2e for asset registration, editing, and deletion

- **Status:** Done
- **Date:** 2026-12-12
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Build
- **Depends on:** [TASK-048](TASK-048-e2e-shared-support.md), [TASK-052](TASK-052-categories-e2e.md)
- **Blocked by:** None
- **Sources:** [PRD-013](../prds/PRD-013-asset-core-data-fields.md), [PRD-014](../prds/PRD-014-asset-statuses.md), [PRD-017](../prds/PRD-017-asset-number-generation.md), [PRD-018](../prds/PRD-018-asset-deletion.md), [PRD-020](../prds/PRD-020-asset-photo.md), [PRD-021](../prds/PRD-021-asset-location-requirement.md), [PRD-023](../prds/PRD-023-asset-registration-date.md), [PRD-033](../prds/PRD-033-map-location-capture.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [ARCH-033](../ARCHITECTURE.md#arch-033)
- **Touches:** `e2e/assets.spec.ts`
- **Thread:** None
- **Issue:** [#59](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/59)

## What
A browser e2e spec proves an admin can register an asset with a photo and coordinates, edit it, and delete it, with required-field validation and a generated read-only number.

**Out of scope:** Search, filters, and the nearby warning ([TASK-054](TASK-054-asset-search-nearby-e2e.md)); map markers ([TASK-055](TASK-055-map-e2e.md)); drag-a-pin map interaction (the coordinate inputs are the keyboard fallback; [PRD-033](../prds/PRD-033-map-location-capture.md)).

## Why
[PRD-013](../prds/PRD-013-asset-core-data-fields.md), [PRD-014](../prds/PRD-014-asset-statuses.md), [PRD-020](../prds/PRD-020-asset-photo.md), and [PRD-021](../prds/PRD-021-asset-location-requirement.md) define the required asset fields; [PRD-017](../prds/PRD-017-asset-number-generation.md) makes the number generated and read-only; [PRD-023](../prds/PRD-023-asset-registration-date.md) records the date; and [PRD-018](../prds/PRD-018-asset-deletion.md) requires confirmed hard deletion. The form and list have Vitest coverage, but no browser spec proves the real multipart upload, coordinate entry, and table round trip.

## How
1. Create `e2e/assets.spec.ts` with `useEnglish(page)` in `test.beforeEach` and `const cleanup = createCleanup()` per test.
2. Sign in as the admin, create a unique category through `api(page)`, track it, and open `/assets/new`.
3. Submit the empty form and expect `This field is required.` for the name and category, `Location is required.`, and `A photo is required.`; the form must stay on `/assets/new`.
4. Fill `Name`, choose the category in the `Category` select, choose `Needs maintenance` in the `Status` select, enter `24.7136` in `Latitude` and `46.6753` in `Longitude`, attach `photoFile()` to the `Photo` file input, and click `Save asset`.
5. Expect the `Asset created.` toast, a return to `/assets`, and a row containing the name, category, and `Needs maintenance`. Read the asset through `getAssets(name)` in `api(page)` and track its ID; assert an asset number was generated.
6. Open `/assets/<id>/edit`; assert the read-only `Asset number` and `Registration date` are shown and the number is not an editable input. Change the name and notes, switch the status to `Good`, click `Save changes`, expect `Asset updated.`, and assert the updated row.
7. From the row's `Actions` menu choose `Delete`, confirm `Delete`, and expect the row to disappear.
8. In `finally`, call `cleanup.run(page)`. Run `npx playwright test e2e/assets.spec.ts` and then `npm run test:e2e`.

## Acceptance criteria
- **Given** an empty create form, **When** the admin submits it, **Then** the name, category, location, and photo validation messages appear and no asset is created.
- **Given** valid name, category, status, coordinates, and a PNG photo, **When** the admin saves, **Then** the API creates the asset, a generated asset number is present, and the list shows the new row.
- **Given** an existing asset, **When** the edit screen opens, **Then** the asset number and registration date are read-only and the number is not editable.
- **Given** the admin edits the name, notes, and status, **When** they save, **Then** the updated values appear in the list.
- **Given** the admin confirms deletion, **When** the dialog closes, **Then** the asset row is gone and the API no longer returns the asset.
- **Given** the spec finishes or fails, **When** cleanup runs, **Then** the temporary asset, photo, and category are removed.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Derived from the approved e2e coverage decision recorded in [TASK-048](TASK-048-e2e-shared-support.md) and the Approved specs in Sources; no new options were offered for this task.

## Spec changes
None.

## Implementation record

- **Started:** 2026-12-12
- **Finished:** 2026-12-12
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| e2e/assets.spec.ts | Created | One browser scenario covering empty-form validation, multipart creation with coordinates and photo, edit, read-only metadata, and confirmed deletion (How steps 1-8) |
| SDD/tasks/TASK-053-asset-registration-e2e.md | Updated | Status and this record |
| SDD/tasks/README.md | Updated | Task status |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given an empty create form, when the admin submits it, then the name, category, location, and photo validation messages appear and no asset is created | `npm run test:e2e -- e2e/assets.spec.ts` -> two `This field is required.` messages, `Location is required.`, `A photo is required.`, URL stays `/assets/new` | Pass |
| 2 | Given valid name, category, status, coordinates, and a PNG photo, when the admin saves, then the API creates the asset, a generated asset number is present, and the list shows the new row | Same spec -> select category and `Needs maintenance`, enter coordinates, attach `photoFile()`, `Save asset`, toast and list row visible; `getAssets(name)` returns a generated `assetNumber` | Pass |
| 3 | Given an existing asset, when the edit screen opens, then the asset number and registration date are read-only and the number is not editable | Same spec -> edit route shows `Asset number`, the generated number, `Registration date`, and no textbox named `Asset number` | Pass |
| 4 | Given the admin edits the name, notes, and status, when they save, then the updated values appear in the list | Same spec -> `Save changes`, `Asset updated.`, list row shows the new name and `Good`; `getAsset(id)` confirms the notes and status | Pass |
| 5 | Given the admin confirms deletion, when the dialog closes, then the asset row is gone and the API no longer returns the asset | Same spec -> row `Actions` -> `Delete` -> confirm, dialog and row disappear; `getAssets(updatedName)` no longer contains the asset | Pass |
| 6 | Given the spec finishes or fails, when cleanup runs, then the temporary asset, photo, and category are removed | `cleanup.run(page)` in `finally`; the post-run API check confirms the category and asset are absent (the already-deleted asset returns an expected 404 during cleanup) | Pass |

Commands run: `npm run test:e2e -- e2e/assets.spec.ts` -> 1 passed; `npm run test:e2e` -> 10 passed.

### Deviations
- `npx playwright ...` remains unusable in this environment; `npm run test:e2e -- <spec>` is the working equivalent and loads the env files.

### Follow-ups
- None.
