# TASK-019: The backend manages asset categories with unique names and an in-use delete block

- **Status:** Ready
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
