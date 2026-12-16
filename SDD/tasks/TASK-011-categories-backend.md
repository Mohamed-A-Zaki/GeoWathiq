# TASK-011: Implement bilingual category APIs with per-language uniqueness, in-use deletion guard, and shared pagination

- **Status:** Not approved
- **Date:** 2026-12-16
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Build
- **Depends on:** [TASK-002](TASK-002-auth-and-session-backend.md), [TASK-005](TASK-005-initial-schema-entities-and-constraints.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md)
- **Blocked by:** Q1 task-planning approval not recorded; dependencies not Done: [TASK-002](TASK-002-auth-and-session-backend.md), [TASK-005](TASK-005-initial-schema-entities-and-constraints.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md) (see [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md))
- **Sources:** [PRD-015](../prds/PRD-015-asset-category-management.md), [PRD-016](../prds/PRD-016-category-fields-and-uniqueness.md), [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [PRD-043](../prds/PRD-043-initial-category-data.md), [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md), [ARCH-003](../ARCHITECTURE.md#arch-003), [ARCH-011](../ARCHITECTURE.md#arch-011), [ARCH-013](../ARCHITECTURE.md#arch-013), [ARCH-017](../ARCHITECTURE.md#arch-017), [ARCH-018](../ARCHITECTURE.md#arch-018), [ARCH-028](../ARCHITECTURE.md#arch-028), [ARCH-029](../ARCHITECTURE.md#arch-029), [ARCH-036](../ARCHITECTURE.md#arch-036), [ARCH-041](../ARCHITECTURE.md#arch-041), [DB-009](../DATABASE.md#db-009), [DB-010](../DATABASE.md#db-010), [DB-012](../DATABASE.md#db-012), [DB-017](../DATABASE.md#db-017)
- **Touches:** backend/src/modules/categories, backend/test/categories
- **Thread:** None

## What

Create the categories module with bilingual list, complete options, create, edit, and delete endpoints that enforce per-language uniqueness and block deletion while any asset row, including soft-deleted rows, uses the category.

**Out of scope:** Categories administration UI ([TASK-021](TASK-021-categories-administration-frontend.md)), initial category seed data ([TASK-010](TASK-010-bootstrap-and-demo-seeds.md)), and asset category usage ([TASK-013](TASK-013-assets-core-backend.md)).

## Why

[PRD-015](../prds/PRD-015-asset-category-management.md) and [PRD-016](../prds/PRD-016-category-fields-and-uniqueness.md) define manageable bilingual categories with required Arabic and English names, uniqueness per language, and an optional description; [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md) blocks deletion while any asset uses the category. [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md) fixes pagination and sorting, and [DB-009](../DATABASE.md#db-009) and [DB-010](../DATABASE.md#db-010) fix the unique and foreign-key constraints.

## How

1. Create `CategoriesModule`, `CategoriesController`, `CategoriesService`, DTOs, and tests under `backend/src/modules/categories/`; expose `GET /api/v1/asset-categories`, `GET /api/v1/asset-categories/options`, `POST /api/v1/asset-categories`, `PATCH /api/v1/asset-categories/:id`, and `DELETE /api/v1/asset-categories/:id`.
2. Allow both authenticated roles to read lists and complete options; require System Admin for create, edit, and delete; export `CategoriesService` with a public method returning all categories in deterministic order for forms, filters, and dashboard summary.
3. Validate DTOs with [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md) rules: trimmed required Arabic name 1 to 100 code points, trimmed required English name 1 to 100 code points, optional trimmed description up to 500 code points stored as `null` when empty; reject unknown properties and never auto-translate between languages.
4. Translate PostgreSQL unique violations to 409 `CATEGORY_NAME_AR_TAKEN` or `CATEGORY_NAME_EN_TAKEN`, with English uniqueness case-insensitive via `lower(trim(name_en))`; update checks exclude the current row.
5. Implement list pagination with fixed pageSize 10, default `created_at desc`, sort by active-language name via `lang=ar|en` or by created date, order asc/desc, and clamp pages beyond the last page; return complete unpaginated options deterministically; map POST to 201, PATCH to 200, valid delete to 204, unknown id to 404.
6. Before deletion check for any `assets` row with the category id regardless of `deleted_at` and return 409 `CATEGORY_IN_USE` when found, keeping the existing FK RESTRICT as backstop; add Jest/Supertest tests for roles, validation boundaries, duplicate Arabic names and case-insensitive duplicate English names, description nulling, list/sort/pagination clamp, options completeness, delete unused, delete blocked by active and soft-deleted asset, and 404 cases.

## Acceptance criteria

- **Given** an authenticated user of either role, **When** requesting `GET /api/v1/asset-categories/options`, **Then** all categories are returned unpaginated in deterministic order.
- **Given** a System Admin creates a category with valid bilingual names and no description, **When** saved, **Then** the response is 201 with `description: null` and no error.
- **Given** an existing Arabic name or an English name differing only by case or surrounding spaces, **When** another category is created or edited, **Then** the API returns 409 with the specific per-language duplicate code and no row changes.
- **Given** category names longer than 100 code points, empty after trimming, or description longer than 500 code points, **When** submitted, **Then** validation returns 400 with the field error code.
- **Given** 25 categories, **When** listing page 99 sorted by active-language name ascending, **Then** the last page is returned with `meta.page` adjusted to the last page.
- **Given** a category referenced by at least one active asset or only by soft-deleted assets, **When** deletion is requested, **Then** the API returns 409 `CATEGORY_IN_USE` and the category remains.
- **Given** an unused category, **When** a System Admin deletes it, **Then** the response is 204 and it disappears from list and options.
- **Given** a Viewer calling any mutation, **When** the request is processed, **Then** the response is 403; tests, type-check, and lint pass.

## Blockers

- Q1 task-planning approval not recorded: the 2026-12-16 [Engineering Planning & Technical Specifications approval](../open-questions/APPROVALS-2026-12-16.md) covers the technical design package; it does not approve this task's execution decision, so the task remains `Not approved`.
- Dependencies not Done: [TASK-002](TASK-002-auth-and-session-backend.md), [TASK-005](TASK-005-initial-schema-entities-and-constraints.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md) (currently `Not approved`); a task starts only after its dependencies are `Done`.

## Open questions

- Should TASK-011 be executed as planned in the approved Engineering Planning package? : recommended: proceed as planned with option A (see Planning decisions)

## Planning decisions

**Q1:** Should TASK-011 be executed as planned in the approved Engineering Planning package?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned using the approved Engineering Planning package, stack, and scope | ✅ | |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | ✅ |

**Outcome:** Not approved: Not decided yet; recommended option A.

## Spec changes

None
