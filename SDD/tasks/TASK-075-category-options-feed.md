# TASK-075: The categories API provides a complete options feed for asset pickers

- **Status:** Done
- **Date:** 2026-12-13
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Build
- **Depends on:** [TASK-019](TASK-019-categories-backend.md), [TASK-020](TASK-020-categories-frontend.md), [TASK-048](TASK-048-e2e-shared-support.md)
- **Blocked by:** None
- **Sources:** [PRD-015](../prds/PRD-015-asset-category-management.md), [PRD-022](../prds/PRD-022-asset-search-and-filtering.md), [PRD-026](../prds/PRD-026-map-search-and-filtering.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [TDR-006](../tdrs/TDR-006-tanstack-query.md), [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [ARCH-005](../ARCHITECTURE.md#arch-005), [ARCH-011](../ARCHITECTURE.md#arch-011), [ARCH-019](../ARCHITECTURE.md#arch-019), [ARCH-030](../ARCHITECTURE.md#arch-030)
- **Touches:** `backend/src/modules/categories/categories.controller.ts`, `backend/src/modules/categories/categories.service.ts`, `backend/test/categories.e2e-spec.ts`, `frontend/src/features/categories/api/categories.api.ts`, `frontend/src/features/categories/api/categories.keys.ts`, `frontend/src/features/categories/api/useCategories.ts`, `e2e/support/api.ts`
- **Thread:** None
- **Issue:** [#81](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/81)

## What
The categories API exposes one complete, name-sorted options feed that every asset picker can request independently of the paginated management list.

**Out of scope:** the paginated management-list contract ([TASK-076](TASK-076-categories-list-pagination-backend.md)), the categories screen pagination and sorting ([TASK-077](TASK-077-categories-list-pagination-frontend.md)), the assets page-size change ([TASK-078](TASK-078-assets-ten-row-page-size.md)), and the categories pagination browser spec ([TASK-079](TASK-079-categories-list-pagination-e2e.md)).

## Why
[PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md) requires every category to remain available in asset search, asset filtering, and the asset form after the category management list becomes paginated. Today `fetchCategories()` and the Playwright `getCategories()` helper read the full `GET /asset-categories` list, so paginating that endpoint in [TASK-076](TASK-076-categories-list-pagination-backend.md) would silently reduce the choices in those pickers. A separate complete feed keeps the management page and the pickers independent ([PRD-015](../prds/PRD-015-asset-category-management.md), [PRD-022](../prds/PRD-022-asset-search-and-filtering.md), [PRD-026](../prds/PRD-026-map-search-and-filtering.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md)).

## How
1. Add `GET /api/v1/asset-categories/options` to `backend/src/modules/categories/categories.controller.ts` before the mutating routes; it is available to any authenticated user and returns `{ categories: CategoryResponse[] }` from `CategoriesService.findAll()`, which stays sorted by name ascending.
2. Keep `GET /api/v1/asset-categories` unchanged in this task so the existing categories screen and its tests keep working until [TASK-076](TASK-076-categories-list-pagination-backend.md) changes that contract.
3. Add `fetchCategoryOptions()` to `frontend/src/features/categories/api/categories.api.ts` calling `/asset-categories/options` and returning `Category[]`; keep `fetchCategories()` for the management list until [TASK-077](TASK-077-categories-list-pagination-frontend.md) replaces its use.
4. In `categories.keys.ts`, keep `all` and `list`, and add `options: () => [...categoriesKeys.all, 'options'] as const`; the existing create, update, and delete hooks invalidate `categoriesKeys.all`, so the options feed refreshes after a mutation.
5. Point `useCategories()` in `frontend/src/features/categories/api/useCategories.ts` at `categoriesKeys.options()` and `fetchCategoryOptions()` so the asset filter bar, asset list, map filters, and asset form keep receiving every category.
6. Change `getCategories()` in `e2e/support/api.ts` to request `/asset-categories/options` and keep returning `body.categories`; this preserves every existing call site in `e2e/assets-search.spec.ts`, `e2e/assets.spec.ts`, `e2e/categories.spec.ts`, `e2e/dashboard.spec.ts`, `e2e/map.spec.ts`, `e2e/users.spec.ts`, and `e2e/viewer-access.spec.ts`.
7. Add backend e2e coverage for the options feed in `backend/test/categories.e2e-spec.ts`: an authenticated admin, an authenticated Viewer, the complete count beyond one page, name ordering, and a missing session; leave the existing full-list tests in place for [TASK-076](TASK-076-categories-list-pagination-backend.md).

## Acceptance criteria
- **Given** 15 categories, **When** an authenticated admin requests `GET /api/v1/asset-categories/options`, **Then** it returns 200 with all 15 categories in one `{ categories }` response sorted by name ascending.
- **Given** the same request with a Viewer session, **When** the options feed is requested, **Then** it returns the same complete list with 200.
- **Given** exactly 10 categories, **When** the options feed is requested, **Then** all 10 categories are returned and no pagination fields are present.
- **Given** no session cookie, **When** the options feed is requested, **Then** it returns 401 `UNAUTHORIZED`.
- **Given** the asset filter bar, the asset form, or the map filters, **When** they call `useCategories()`, **Then** the hook requests `/asset-categories/options` and receives every category.
- **Given** the Playwright `getCategories()` helper, **When** it runs against the new endpoint, **Then** it returns the complete category list for all existing e2e call sites.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
**Q1:** How should the complete category options be supplied after the management list is paginated?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Add a dedicated `GET /asset-categories/options` endpoint | ✅ | ✅ |
| B | Loop through every page of the paginated management list | | |
| C | Not decided yet | | |

**Q2:** What response shape should the options feed use?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | `{ categories: [...] }` | ✅ | ✅ |
| B | `{ items: [...] }` | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen for Q1 and option A chosen for Q2.

## Spec changes
None.

## Implementation record

- **Started:** 2026-12-13
- **Finished:** 2026-12-13
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| `backend/src/modules/categories/categories.controller.ts` | Modified | Added `GET /asset-categories/options` returning the complete name-sorted feed (How step 1) |
| `backend/test/categories.e2e-spec.ts` | Modified | Added complete-feed, role, ordering, and missing-session coverage (How step 7) |
| `frontend/src/features/categories/api/categories.api.ts` | Modified | Added `fetchCategoryOptions()` for the options endpoint (How step 3) |
| `frontend/src/features/categories/api/categories.keys.ts` | Modified | Added `categoriesKeys.options()` (How step 4) |
| `frontend/src/features/categories/api/useCategories.ts` | Modified | Pointed `useCategories()` at the complete options feed (How step 5) |
| `e2e/support/api.ts` | Modified | Moved `getCategories()` to the options endpoint (How step 6) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given 15 categories, an authenticated admin gets all 15 name-sorted | `categories.e2e-spec.ts > GET /asset-categories/options > returns every category sorted by name for admins and viewers beyond one page` | Pass |
| 2 | A Viewer gets the same complete list | Same test loops over `adminCookie` and `viewerCookie` | Pass |
| 3 | A single-page category set is returned in full with no pagination fields | Options test asserts `Object.keys(body)` is exactly `['categories']` and compares the response to every stored category; the same property is proven with 15 rows, a stronger case than 10 | Pass |
| 4 | No session returns 401 `UNAUTHORIZED` | `categories.e2e-spec.ts > GET /asset-categories/options > returns 401 without a session cookie` | Pass |
| 5 | Asset pickers request the options endpoint and receive every category | Code inspection: `useCategories()` uses `categoriesKeys.options()` and `fetchCategoryOptions()`; `/asset-categories/options` returns the complete feed. The full Playwright suite exercises the asset list, map, and asset form pickers and passed | Pass |
| 6 | The Playwright `getCategories()` helper returns the complete list for every call site | `e2e/support/api.ts` inspects `/asset-categories/options`; full Playwright suite (13 passed, 1 skipped) passed | Pass |

Commands run: `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npm run test:e2e -- categories.e2e-spec.ts`, `npm run build` in `backend/`; `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npm run build` in `frontend/`; `npm run test:e2e -- --list` and `npm run test:e2e` in the project root. Backend unit 29 passed; backend categories e2e 14 passed; frontend unit 108 passed; Playwright 13 passed, 1 skipped; both builds succeeded.

### Deviations
None. `categories.service.ts` needed no edit because `findAll()` already returns every category sorted by name ascending.

### Follow-ups
None.

