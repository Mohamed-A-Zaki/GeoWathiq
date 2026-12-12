# TASK-019: The backend manages asset categories with unique names and an in-use delete block

- **Status:** Done
- **Date:** 2026-12-11
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Build
- **Depends on:** [TASK-006](TASK-006-seed-admin-and-categories.md), [TASK-012](TASK-012-guards-csrf-and-forced-change.md)
- **Blocked by:** None
- **Sources:** [PRD-015](../prds/PRD-015-asset-category-management.md), [PRD-016](../prds/PRD-016-asset-category-fields-and-uniqueness.md), [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md), [DB-009](../DATABASE.md#db-009), [DB-010](../DATABASE.md#db-010), [ARCH-003](../ARCHITECTURE.md#arch-003), [ARCH-005](../ARCHITECTURE.md#arch-005), [ARCH-011](../ARCHITECTURE.md#arch-011)
- **Touches:** `backend/src/modules/categories/`, `backend/test/`
- **Thread:** None
- **Issue:** [#23](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/23)

## What
The backend exposes admin-only category create, edit, and delete plus an authenticated list, with unique names and a clear refusal when a category still has assets.

**Out of scope:** the categories screen ([TASK-020](TASK-020-categories-frontend.md)) and the asset form's category choices ([TASK-029](TASK-029-asset-form.md)).

## Why
[PRD-015](../prds/PRD-015-asset-category-management.md) requires exactly one category per asset and admin-managed categories; [PRD-016](../prds/PRD-016-asset-category-fields-and-uniqueness.md) fixes the name/description fields and uniqueness; [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md) blocks deleting a category with assets. [ARCH-011](../ARCHITECTURE.md#arch-011) keeps the module surface to its service.

**Follow-up:** [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md) changes this full-list contract; [TASK-075](TASK-075-category-options-feed.md) adds the complete options feed and [TASK-076](TASK-076-categories-list-pagination-backend.md) paginates the management list. The CRUD and in-use rules in this task stay as recorded.

## How
1. Create `backend/src/modules/categories/categories.controller.ts`, `categories.service.ts`, and DTOs; reuse the entity from `categories/entities/asset-category.entity.ts`.
2. `GET /api/v1/asset-categories` returns categories sorted by name for any authenticated user; `POST`, `PATCH /:id`, and `DELETE /:id` require the `system_admin` role.
3. Validate a trimmed, non-empty name and an optional description; map the unique-name violation to 409 `CATEGORY_NAME_TAKEN`.
4. On delete, rely on the `assets.category_id` `ON DELETE RESTRICT` FK and map SQLSTATE 23503 to 409 `CATEGORY_IN_USE` naming the category; return 404 for an unknown id.
5. Add API tests for create, duplicate name, edit, delete unused, delete in use, and Viewer denial.

## Acceptance criteria
- **Given** a System Admin, **When** they create a category with a unique name, **Then** it is stored with the trimmed name and optional description and appears in the list.
- **Given** an existing category name, **When** another category is created with the same name, **Then** the response is 409 `CATEGORY_NAME_TAKEN` and no row is added.
- **Given** a category with no assets, **When** the admin deletes it, **Then** it is permanently removed.
- **Given** a category referenced by at least one asset, **When** the admin deletes it, **Then** the response is 409 `CATEGORY_IN_USE` and the category remains.
- **Given** a Viewer, **When** they call any mutating category endpoint, **Then** it returns 403.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered.

## Spec changes
None.

## Implementation record

- **Started:** 2026-12-11
- **Finished:** 2026-12-11
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| `backend/src/modules/categories/categories.module.ts` | Created | Registers the categories controller/service and exports the service ([ARCH-009](../ARCHITECTURE.md#arch-009), [ARCH-011](../ARCHITECTURE.md#arch-011)) |
| `backend/src/modules/categories/categories.controller.ts` | Created | `GET` list for any authenticated user; admin-only `POST`, `PATCH /:id`, `DELETE /:id` (How steps 2-4) |
| `backend/src/modules/categories/categories.service.ts` | Created | Repository CRUD, sorted list, trimmed fields, unique-name and in-use mappings (How steps 1-4) |
| `backend/src/modules/categories/dto/create-category.dto.ts` | Created | Trimmed non-empty name and optional description validation (How step 3) |
| `backend/src/modules/categories/dto/update-category.dto.ts` | Created | Partial rename/description update validation (How step 3) |
| `backend/src/app.module.ts` | Modified | Imports `CategoriesModule` so the routes are mounted |
| `backend/test/categories.e2e-spec.ts` | Created | API coverage for create, duplicate, edit, delete unused, delete in use, validation, not-found, and Viewer denial (How step 5) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a System Admin, When they create a category with a unique name, Then it is stored with the trimmed name and optional description and appears in the list | e2e `POST /api/v1/asset-categories > creates a category with the trimmed name and optional description` (201; stored name/description trimmed) and `GET /api/v1/asset-categories > lists categories sorted by name for any authenticated user` (admin and Viewer both see it) | Pass |
| 2 | Given an existing category name, When another category is created with the same name, Then the response is 409 `CATEGORY_NAME_TAKEN` and no row is added | e2e `rejects a duplicate name with 409 CATEGORY_NAME_TAKEN and adds no row` (409, row count stays 1) | Pass |
| 3 | Given a category with no assets, When the admin deletes it, Then it is permanently removed | e2e `DELETE /api/v1/asset-categories/:id > permanently removes a category with no assets` (204, row is `null`) | Pass |
| 4 | Given a category referenced by at least one asset, When the admin deletes it, Then the response is 409 `CATEGORY_IN_USE` and the category remains | e2e `refuses to delete a category referenced by an asset with 409 CATEGORY_IN_USE` (409, message names the category, row remains) | Pass |
| 5 | Given a Viewer, When they call any mutating category endpoint, Then it returns 403 | e2e `role denial > blocks a Viewer from every mutating category endpoint with 403` (`POST`/`PATCH`/`DELETE` all 403 `NOT_AUTHORIZED`, row unchanged) | Pass |

Commands run:
- `yarn typecheck` → exit 0
- `yarn lint` → exit 0, no findings
- `yarn build` → `Done`
- `yarn test --runInBand` → 3 suites, 15 tests passed
- `yarn test:e2e --runInBand categories` → 1 suite, 12 tests passed
- `yarn test:e2e --runInBand` → 5 suites, 48 tests passed (local PostGIS DB)

### Deviations
- **Response envelope:** responses use `{ categories }` / `{ category }`, matching the existing users and auth controllers; the How did not fix a body shape.
- **Blank description:** a whitespace-only description is trimmed and stored as `null` ([PRD-016](../prds/PRD-016-asset-category-fields-and-uniqueness.md) makes it optional).
- **Extra coverage:** added blank-name validation and unknown-id 404 tests (`CATEGORY_NOT_FOUND`) beyond the five acceptance criteria, matching How steps 3-4.
- **Claim:** the stale `backend-categories` claim was released and the task claimed as `main` before work, then released on completion.

### Follow-ups
- [TASK-021](TASK-021-assets-backend-core.md) should consume the exported `CategoriesService` for the one-category-per-asset check instead of importing the category entity ([ARCH-005](../ARCHITECTURE.md#arch-005), [ARCH-011](../ARCHITECTURE.md#arch-011)).

