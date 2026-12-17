# TASK-011: Implement bilingual category APIs with per-language uniqueness, in-use deletion guard, and shared pagination

- **Status:** Done
- **Date:** 2026-12-17
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Build
- **Depends on:** [TASK-002](TASK-002-auth-and-session-backend.md), [TASK-005](TASK-005-initial-schema-entities-and-constraints.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md)
- **Blocked by:** None
- **Sources:** [PRD-015](../prds/PRD-015-asset-category-management.md), [PRD-016](../prds/PRD-016-category-fields-and-uniqueness.md), [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [PRD-043](../prds/PRD-043-initial-category-data.md), [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md), [ARCH-003](../ARCHITECTURE.md#arch-003), [ARCH-011](../ARCHITECTURE.md#arch-011), [ARCH-013](../ARCHITECTURE.md#arch-013), [ARCH-017](../ARCHITECTURE.md#arch-017), [ARCH-018](../ARCHITECTURE.md#arch-018), [ARCH-028](../ARCHITECTURE.md#arch-028), [ARCH-029](../ARCHITECTURE.md#arch-029), [ARCH-036](../ARCHITECTURE.md#arch-036), [ARCH-041](../ARCHITECTURE.md#arch-041), [DB-009](../DATABASE.md#db-009), [DB-010](../DATABASE.md#db-010), [DB-012](../DATABASE.md#db-012), [DB-017](../DATABASE.md#db-017)
- **Touches:** backend/src/modules/categories, backend/test/categories
- **Thread:** None
- **Issue:** [#117](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/117)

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

None

## Open questions

None

## Planning decisions

**Q1:** Should TASK-011 be executed as planned in the approved Engineering Planning package?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned using the approved Engineering Planning package, stack, and scope | ✅ | ✅ |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen ([owner answer](../open-questions/ANSWERS-2026-12-17-tasks.md), 2026-12-17).

## Spec changes

None

## Implementation record

- **Started:** 2026-12-17
- **Finished:** 2026-12-17
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| backend/src/modules/categories/categories.module.ts | Created | Registers `CategoriesController`, provides and exports `CategoriesService` (How steps 1 and 2) |
| backend/src/modules/categories/categories.controller.ts | Created | Endpoints at `/api/v1/asset-categories` for list, options, create, edit, and delete; both-role reads, `@Roles('system_admin')` mutations, UUID validation pipe, mutation context, and OpenAPI metadata (How steps 1, 2, 5) |
| backend/src/modules/categories/categories.service.ts | Created | Category list with fixed page size, sort, direction, `lang`, clamp, and deterministic tiebreak; complete options; exported `listAllCategories`; create/edit/delete with trimming, description nulling, per-language unique-conflict mapping, in-use guard including soft-deleted assets, FK backstop mapping, and security/error logging (How steps 2–6) |
| backend/src/modules/categories/dto/create-category.dto.ts | Created | Create payload DTO using the shared category name and description validators (How step 3) |
| backend/src/modules/categories/dto/update-category.dto.ts | Created | Partial edit DTO with optional `nameAr`, `nameEn`, and nullable `description` validators (How steps 3 and 4) |
| backend/src/modules/categories/dto/list-categories-query.dto.ts | Created | List query validation for `page`, `sort=name|created_at`, `order=asc|desc`, and `lang=ar|en` with default `ar` (How step 5) |
| backend/src/modules/categories/dto/category-response.dto.ts | Created | OpenAPI definitions for `CategoryResponseDto`, list metadata, list response, and options response (How step 1) |
| backend/src/app.module.ts | Modified | Imports `CategoriesModule` into the application module (How step 1) |
| backend/package.json | Modified | Adds the `test:categories` script mirroring `test:users` (How step 6; outside `Touches`, adjacent tooling deviation) |
| backend/test/categories/jest-e2e.json | Created | Jest configuration for the categories API suite (How step 6) |
| backend/test/categories/env.setup.ts | Created | Test environment mapping `TEST_DATABASE_URL` to the app database for the suite |
| backend/test/categories/helpers/categories-test-database.ts | Created | Resets the disposable test database to a freshly migrated schema |
| backend/test/categories/categories.e2e-spec.ts | Created | 24 Jest/Supertest tests against real PostgreSQL/PostGIS covering roles, validation boundaries, duplicate Arabic and case/space-insensitive English names on create and edit, description nulling, pagination, clamp, sorting by active-language name, options completeness, unused delete, active and soft-deleted asset in-use block, 404/400 id cases, logging, and OpenAPI (How step 6) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given an authenticated user of either role, When requesting `GET /api/v1/asset-categories/options`, Then all categories are returned unpaginated in deterministic order. | `categories.e2e-spec.ts > GET /api/v1/asset-categories/options > returns every category unpaginated in deterministic created_at ASC, id ASC order for both roles and via the exported service method`; `authorization and route surface > allows both roles to read category lists and complete options` | Pass |
| 2 | Given a System Admin creates a category with valid bilingual names and no description, When saved, Then the response is 201 with `description: null` and no error. | `categories.e2e-spec.ts > POST /api/v1/asset-categories > creates a category with trimmed bilingual names and description null when omitted, and logs a security event` | Pass |
| 3 | Given an existing Arabic name or an English name differing only by case or surrounding spaces, When another category is created or edited, Then the API returns 409 with the specific per-language duplicate code and no row changes. | `POST /api/v1/asset-categories > rejects duplicate Arabic names after trimming with 409 CATEGORY_NAME_AR_TAKEN and leaves rows unchanged`; `... rejects English names differing only by case or surrounding spaces with 409 CATEGORY_NAME_EN_TAKEN`; `PATCH /api/v1/asset-categories/:id > rejects duplicate Arabic and English names on edit, excludes the current row, and leaves the row unchanged`; `... succeeds when a category keeps or adjusts only the case of its own names` | Pass |
| 4 | Given category names longer than 100 code points, empty after trimming, or description longer than 500 code points, When submitted, Then validation returns 400 with the field error code. | `POST /api/v1/asset-categories > accepts exact 100-code-point names and 500-code-point descriptions, and rejects 101/501 limits with field codes`; `... rejects missing, empty, whitespace-only, and non-string fields with required or length codes`; `... rejects unknown properties without creating a row`; `PATCH /api/v1/asset-categories/:id > rejects empty, unknown-field, and out-of-limit edit payloads with field codes` | Pass |
| 5 | Given 25 categories, When listing page 99 sorted by active-language name ascending, Then the last page is returned with `meta.page` adjusted to the last page. | `categories.e2e-spec.ts > GET /api/v1/asset-categories > clamps page 99 to the last page and sorts by the active-language name ascending`; `... lists 10 newest categories first by default and returns an empty page when no categories exist`; `... uses id as a deterministic tiebreaker when created_at values match`; `... rejects invalid query parameters with field codes` | Pass |
| 6 | Given a category referenced by at least one active asset or only by soft-deleted assets, When deletion is requested, Then the API returns 409 `CATEGORY_IN_USE` and the category remains. | `categories.e2e-spec.ts > DELETE /api/v1/asset-categories/:id > blocks deletion with 409 CATEGORY_IN_USE while an active asset references the category and succeeds after the asset is removed`; `... blocks deletion with 409 CATEGORY_IN_USE when only soft-deleted assets reference the category` | Pass |
| 7 | Given an unused category, When a System Admin deletes it, Then the response is 204 and it disappears from list and options. | `categories.e2e-spec.ts > DELETE /api/v1/asset-categories/:id > deletes an unused category with 204, removes it from list and options, and logs a security event` | Pass |
| 8 | Given a Viewer calling any mutation, When the request is processed, Then the response is 403; tests, type-check, and lint pass. | `categories.e2e-spec.ts > authorization and route surface > returns 403 NOT_AUTHORIZED when a Viewer calls any category mutation`; `... returns 401 UNAUTHORIZED for unauthenticated calls to every category endpoint`; `... returns 404 CATEGORY_NOT_FOUND for an unknown id and 400 ID_INVALID for an invalid id`; `... documents the category endpoints and DTOs in the OpenAPI document`; commands below | Pass |

Commands run: `yarn build` : passed (nest build, run through `test:categories`); `yarn typecheck` : passed (tsc --noEmit); `yarn lint` : passed (0 errors); `yarn format:check` : passed (all matched files use Prettier style); `yarn test:categories` with `TEST_DATABASE_URL` pointing at local PostgreSQL/PostGIS database `geowathiq_test` : passed (1 suite, 24 tests); `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify` then `check` : 0 errors, 0 warnings. [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md) quality matrix row: Backend/API behavior without schema change (data access changed; authorization and shared validation also touched) - changed scope: categories module, controllers, DTOs, service data access, and real-PostgreSQL integration tests; checks run: build, strict typecheck, lint/format, and categories API + PostgreSQL integration suite, all pass.

### Deviations
- `backend/package.json`: added the `test:categories` script outside `Touches`, mirroring `test:users`, so the required Jest/Supertest suite runs through the standard script (How step 6).
- Detail codes not fixed by the specs were chosen inside the task, following the users module conventions: a non-UUID `:id` returns 400 `VALIDATION_FAILED` with `{ field: 'id', code: 'ID_INVALID' }`, an empty `PATCH` body returns 400 `VALIDATION_FAILED` with `{ field: 'body', code: 'AT_LEAST_ONE_FIELD_REQUIRED' }`, and list query validation errors use `PAGE_INVALID`, `SORT_INVALID`, `ORDER_INVALID`, and `LANG_INVALID` with defaults `created_at`, `desc`, and `lang=ar`.
- `GET /api/v1/asset-categories/options` and the exported `CategoriesService.listAllCategories()` return categories in `created_at ASC, id ASC` order; the specs only require a deterministic order.
- Conflict codes map from the existing PostgreSQL unique indexes `uix_asset_categories_name_ar` and `uix_asset_categories_name_en_lower` instead of a separate pre-check query, so the database constraints enforce case-insensitive English uniqueness and exclude the edited row automatically; the in-use pre-check queries `assets` with `category_id` regardless of `deleted_at`, and the `fk_assets_category` violation still maps to 409 `CATEGORY_IN_USE` as a backstop.
- Security events are named `category_created`, `category_updated`, and `category_deleted` with the actor, target category id, action, request, and client fields per the logging contract in [PROJECT-TECHNICAL-SPEC.md](../engineering-plan/PROJECT-TECHNICAL-SPEC.md#5-technical-and-security-logging).

### Follow-ups
- `backend/test/categories/helpers/categories-test-database.ts` mirrors the fixed table/sequence/enum drop list from the users and seeds test helpers; when future migrations add schema objects, all helpers must be updated together or consolidated.
- The existing frontend prototype categories code still expects the older `{ categories }` / single-name contract; [TASK-021](TASK-021-categories-administration-frontend.md) must consume the approved v2 `{ items }` / `nameAr` / `nameEn` contract.
