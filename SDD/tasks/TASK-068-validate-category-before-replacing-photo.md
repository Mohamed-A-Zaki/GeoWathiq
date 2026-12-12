# TASK-068: Validate the asset category before writing a replacement photo

- **Status:** Done
- **Date:** 2026-12-12
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Fix
- **Depends on:** [TASK-021](TASK-021-assets-backend-core.md), [TASK-022](TASK-022-asset-photo-storage.md)
- **Blocked by:** None
- **Sources:** [PRD-020](../prds/PRD-020-asset-photo.md), [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md), [ARCH-038](../ARCHITECTURE.md#arch-038), [DB-013](../DATABASE.md#db-013)
- **Touches:** `backend/src/modules/assets/assets.service.ts`, `backend/src/modules/assets/assets.service.spec.ts`
- **Thread:** None
- **Issue:** [#74](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/74)

## What
An asset update that targets a missing category rejects without writing the replacement photo file.

**Out of scope:** the create flow (it already validates before writing), photo type/size validation, and the storage abstraction.

## Why
The [FEAT-002](../features/FEAT-002-asset-registry.md) review found `assets.service.ts:348-355` writes the replacement photo at line 349 and then calls `assertCategoryExists` at line 353. When that call throws `INVALID_CATEGORY`, execution never reaches the rollback `try/catch` at line 377, so the new file stays on disk with no asset row pointing at it. [ARCH-038](../ARCHITECTURE.md#arch-038) and [DB-013](../DATABASE.md#db-013) require a failed replace to leave no orphan file.

## How
1. In `AssetsService.update`, keep `previousPhotoPath` as today but move the `nextPhotoPath` assignment below the existing category block (`if (dto.categoryId !== undefined && dto.categoryId !== asset.categoryId) { ... }`) so an invalid category throws before `storage.saveAssetPhoto` runs.
2. Leave the existing `save` rollback in place: if the category is deleted after validation, the foreign-key error still deletes `nextPhotoPath` and maps to `INVALID_CATEGORY`.
3. Add `backend/src/modules/assets/assets.service.spec.ts` with mocked `Repository<Asset>`, `CategoriesService`, and `StorageService`; build an `Asset` with `Object.assign(new Asset(), ...)`.
   - Invalid category with a replacement photo: `update` rejects with `INVALID_CATEGORY`, and `saveAssetPhoto` is not called.
   - Invalid category without a photo: `update` rejects with `INVALID_CATEGORY` and performs no file operation.
   - Valid category with a replacement photo: `saveAssetPhoto` is called, `deleteAssetPhoto` receives the previous path, and the saved row is returned.
4. Run `yarn test`, `yarn typecheck`, `yarn lint`, and `yarn format:check` in `backend/`.

## Acceptance criteria
- **Given** an asset update with a replacement photo and a category id that no longer exists, **When** `update` runs, **Then** it rejects with `INVALID_CATEGORY` before `saveAssetPhoto` is called and leaves no new file.
- **Given** an asset update with a missing category and no photo, **When** `update` runs, **Then** it rejects with `INVALID_CATEGORY` and performs no file operation.
- **Given** an asset update with a valid category and a replacement photo, **When** `update` succeeds, **Then** the new photo is saved, the previous photo is deleted, and the updated asset is returned.
- **Given** the category disappears between validation and save, **When** the foreign-key error occurs, **Then** the new file is deleted and `INVALID_CATEGORY` is returned.
- **Given** the [TASK-021](TASK-021-assets-backend-core.md) and [TASK-022](TASK-022-asset-photo-storage.md) acceptance scenarios, **When** the backend suites run, **Then** they still pass.
- **Given** the backend, **When** `yarn test`, `yarn typecheck`, `yarn lint`, and `yarn format:check` execute, **Then** they pass.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
**Q1:** How should the update avoid leaving an orphan photo when the category is invalid?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Validate the category before writing the replacement photo | ✅ | ✅ |
| B | Write the photo first and delete it when category validation fails | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A.

## Spec changes
None.

## Implementation record

- **Started:** 2026-12-12
- **Finished:** 2026-12-12
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| backend/src/modules/assets/assets.service.ts | Modified | Category validation now runs before the replacement photo is written (How steps 1-2) |
| backend/src/modules/assets/assets.service.spec.ts | Created | Regression coverage for the missing-category photo path, no-photo path, valid replacement, and save-time FK rollback (How step 3) |
| SDD/tasks/TASK-068-validate-category-before-replacing-photo.md | Updated | Status and this record |
| SDD/tasks/README.md | Updated | Task status |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given an update with a replacement photo and a missing category, when it runs, then it rejects before saveAssetPhoto and leaves no new file | ssets.service.spec.ts > rejects a missing category before saving the replacement photo (failed before the fix with one save call, passes after) | Pass |
| 2 | Given an update with a missing category and no photo, when it runs, then it rejects with INVALID_CATEGORY and no file operation | ssets.service.spec.ts > rejects a missing category without touching photo files | Pass |
| 3 | Given a valid category and a replacement photo, when the update succeeds, then the new photo is saved, the previous one is deleted, and the row is returned | ssets.service.spec.ts > stores a valid replacement and removes the previous photo | Pass |
| 4 | Given the category disappears between validation and save, when the FK error occurs, then the new file is deleted and INVALID_CATEGORY is returned | ssets.service.spec.ts > rolls back the new photo when the category disappears during save | Pass |
| 5 | Given the [TASK-021](TASK-021-assets-backend-core.md) and [TASK-022](TASK-022-asset-photo-storage.md) scenarios, when the backend suites run, then they still pass | yarn test -> 6 suites, 29 tests passed; yarn test:e2e asset-photos.e2e-spec.ts -> 10 tests passed | Pass |
| 6 | Given the backend, when test, typecheck, lint, and format check run, then they pass | Commands below | Pass |

Commands run: `yarn test` -> 6 suites, 29 tests passed; `yarn typecheck` -> pass; `yarn lint` -> pass; `yarn format:check` -> pass; `yarn test:e2e asset-photos.e2e-spec.ts` -> 10 tests passed.

### Deviations
- None.

### Follow-ups
- None.