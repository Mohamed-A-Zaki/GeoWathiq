# TASK-033: Align the Categories administration screen and dialogs with the approved prototype under DS-040

- **Status:** Done
- **Date:** 2026-12-19
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Build
- **Depends on:** [TASK-021](TASK-021-categories-administration-frontend.md), [TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md), [TASK-030](TASK-030-app-shell-visual-parity.md)
- **Blocked by:** None
- **Sources:** [PRD-001](../prds/PRD-001-user-roles-and-permissions.md), [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-015](../prds/PRD-015-asset-category-management.md), [PRD-016](../prds/PRD-016-category-fields-and-uniqueness.md), [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [PRD-041](../prds/PRD-041-supported-browsers.md), [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md), [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md), [DS-001](../design-system/README.md#ds-001), [DS-002](../design-system/README.md#ds-002), [DS-004](../design-system/README.md#ds-004), [DS-005](../design-system/README.md#ds-005), [DS-008](../design-system/README.md#ds-008), [DS-010](../design-system/README.md#ds-010), [DS-012](../design-system/README.md#ds-012), [DS-017](../design-system/README.md#ds-017), [DS-018](../design-system/README.md#ds-018), [DS-023](../design-system/README.md#ds-023), [DS-024](../design-system/README.md#ds-024), [DS-026](../design-system/README.md#ds-026), [DS-027](../design-system/README.md#ds-027), [DS-031](../design-system/README.md#ds-031), [DS-035](../design-system/README.md#ds-035), [DS-037](../design-system/README.md#ds-037), [DS-038](../design-system/README.md#ds-038), [DS-039](../design-system/README.md#ds-039), [DS-040](../design-system/README.md#ds-040)
- **Touches:** frontend/src/features/categories, frontend/src/shared/i18n/locales/ar/categories.json, frontend/src/shared/i18n/locales/en/categories.json, backend/src/modules/categories, backend/test/categories
- **Thread:** None
- **Issue:** [#139](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/139)

## What

Bring the Categories page (table, assets-count column and use-count badges, pagination, category dialog, delete blocked/confirm dialogs) to visual parity with the approved prototype under [DS-040](../design-system/README.md#ds-040), including the per-category `assetCount` field on every category API response needed to match the deletion rule ([PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md)), without changing category rules or other API behavior.

**Out of scope:** Database schema or migrations, token/primitive internals ([TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md)), shell layout ([TASK-030](TASK-030-app-shell-visual-parity.md)), other endpoints' behavior, and final cross-screen verification ([TASK-035](TASK-035-global-visual-check.md)).

## Why

[DS-040](../design-system/README.md#ds-040) makes the prototype's layout, ordering, colors, and components binding for all eight screens excluding demo-only elements. Categories combines a table, bilingual fields with counters, in-use badges, and blocked/confirm delete dialogs, so the whole screen and its dialogs must be aligned together; the prototype's count badge and blocked-delete warning also need the category's in-use asset count, which must include soft-deleted assets to match [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md).

## How

1. Expose `assetCount` on every `CategoryResponse` returned by the backend categories list, options, create, and update endpoints: the count of all `assets` rows whose `category_id` is the category, including rows with `deleted_at IS NOT NULL`; a newly created category returns `0`; document it in `CategoryResponseDto` and verify it in the categories API tests.
2. Restyle `CategoriesPage` to the prototype Categories screen: page header with title/subtitle and Add category action, card containing the table and pagination. Use prototype columns in order: Arabic name, English name, description, assets count (formatted count plus count badge: neutral `In use` badge when `assetCount > 0`, active/green `Unused` badge when `assetCount = 0`, per the approved prototype under [DS-040](../design-system/README.md#ds-040)), created date `DD/MM/YYYY`, and edit/delete icon actions.
3. Restyle pagination to the prototype `.pagination`/`.page-btn` styles, visible for every non-empty list and hidden only when empty; keep 10-row page size, range line, numbered pages with ellipses, and previous/next logical order.
4. Restyle the Category create/edit dialog to the shared 460px modal shell: Arabic name field (required, `0/100` counter, help text), English name field (required, `0/100` counter, help text), optional description textarea (`0/500` counter, help text), per-language duplicate and limit errors, general error alert, cancel and save buttons; ensure no forced input direction (`dir="ltr"`/`dir="auto"` removed if present) and no hard-coded LTR for English name.
5. Restyle the Delete category dialog to the prototype warning alert with the in-use asset count and blocked state before any request when `assetCount > 0` (no destructive confirm, only Cancel), or the danger confirmation with item name and consequences when `assetCount = 0`; keep soft-delete/category retention copy per PRDs, 44px touch hit areas, and the blocked warning fallback if the server returns `CATEGORY_IN_USE` after opening an apparently unused category.
6. Keep product copy in both languages and preserve existing mutation invalidation, validation, and error mapping behavior; do not add a demo-only note or demo state control.
7. Update CategoriesPage, CategoryDialog, DeleteCategoryDialog, and categories API/hook tests for prototype table columns/styles, assets-count values and count badges in both badge states, pagination visibility, field counters, pre-request blocked and server-refusal delete dialog states, direction behavior, and the backend `assetCount` contract; run frontend and backend typecheck, lint, format:check, tests, and build.

## Acceptance criteria

- **Given** a System Admin opens the Categories page in Arabic and English, **When** compared with the approved prototype under [DS-040](../design-system/README.md#ds-040), **Then** the page header, table columns/order including the assets-count column with neutral `In use` badges for non-zero counts and active/green `Unused` badges for zero counts, description wrapping, edit/delete icon actions, and pagination match the prototype excluding demo-only elements.
- **Given** a non-empty categories list, **When** the table renders, **Then** the prototype-styled pagination shows range line, page buttons, and previous/next in reading direction; **Given** zero categories, **Then** the empty state shows and pagination is hidden.
- **Given** the Category create/edit dialog, **When** opened, **Then** it uses the 460px modal shell with the three fields in prototype order, required markers, `0/100`, `0/100`, `0/500` counters, help texts, per-language errors, and cancel/save actions.
- **Given** a category that is in use versus unused, **When** delete is requested, **Then** the blocked dialog shows the warning alert with the in-use asset count and no destructive confirm before any delete request, or the confirmation shows the danger state and destructive delete action, matching the prototype; a server `CATEGORY_IN_USE` refusal still shows the blocked warning with no destructive confirm.
- **Given** Arabic RTL and English LTR, **When** the Categories page and dialogs render, **Then** inputs and layout follow page direction with no forced `dir` attribute and no clipped controls at mobile widths.
- **Given** the categories frontend and backend code, **When** typecheck, lint, format:check, tests, and build run, **Then** all pass.
- **Given** categories with active assets, soft-deleted assets, or no assets, **When** category list, options, create, or update responses are read, **Then** every category includes `assetCount` counting all assets in the category including soft-deleted assets (`0` for new or empty categories), and the OpenAPI document documents the field.

## Blockers

None. All listed dependencies are `Done` (Q1 approved 2026-12-18, [owner answer](../open-questions/ANSWERS-2026-12-18-parity-tasks-and-stage.md)).

## Open questions

None

## Planning decisions

**Q1:** Should [TASK-033](TASK-033-categories-visual-parity.md) be executed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040)?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040) | ✅ | ✅ |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner in writing on 2026-12-18 ([owner answer](../open-questions/ANSWERS-2026-12-18-parity-tasks-and-stage.md)).

**Q2 (2026-12-19):** How should the remaining count-dependent Categories parity work be scoped, and which count-badge semantics apply where the task text conflicted with the approved prototype?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Expand TASK-033 to include the backend `assetCount` field and frontend count-dependent parity in one task | | ✅ |
| B | Plan a separate backend task for `assetCount`, then finish TASK-033 | ✅ | |
| C | Close TASK-033 on count-free parity only | | |
| D | Not decided yet | | |

**Outcome:** Option A chosen for scope by the technical owner in writing on 2026-12-19; for badge semantics the technical owner chose to follow the approved prototype under [DS-040](../design-system/README.md#ds-040): neutral `In use` for a non-zero count and active/green `Unused` for a zero count ([owner answer](../open-questions/ANSWERS-2026-12-19-task-033.md)). This supersedes the earlier count-free deferral recorded for this task.

## Spec changes

The 2026-12-19 [owner answer](../open-questions/ANSWERS-2026-12-19-task-033.md) records the binding clarifications: [PROJECT-TECHNICAL-SPEC](../engineering-plan/PROJECT-TECHNICAL-SPEC.md) `CategoryResponse` and [TECH-SPEC-FEAT-002](../engineering-plan/TECH-SPEC-FEAT-002.md) now include `assetCount` (all assets including soft-deleted, matching [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md)), and [components.md](../design-system/components.md) states the prototype count-badge semantics. [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md) and [DS-040](../design-system/README.md#ds-040) rules are unchanged; the earlier [visual-parity answer](../open-questions/ANSWERS-2026-12-18-visual-parity.md) remains in force.

## Implementation record

- **Started:** 2026-12-18
- **Finished:** 2026-12-19
- **Result:** Done — full visual parity for the Categories page, table, dialogs, and the backend `assetCount` contract is implemented and verified.

### Files
| Path | Change | Purpose |
|---|---|---|
| backend/src/modules/categories/categories.service.ts | Updated | Added `assetCount` to `CategoryResponse`; list and options use a grouped count of all assets per category (including soft-deleted), update returns the category's current count, and create returns `0` (How step 1) |
| backend/src/modules/categories/dto/category-response.dto.ts | Updated | Documented the `assetCount` response property in OpenAPI (How step 1) |
| backend/test/categories/categories.e2e-spec.ts | Updated | Category shape keys include `assetCount`; exact create/list expectations include `assetCount`; new test verifies active plus soft-deleted counts across list, options, update, and create (How steps 1, 7) |
| frontend/src/features/categories/types.ts | Updated | Added `assetCount: number` to the `Category` response type (How steps 1, 2) |
| frontend/src/features/categories/components/CategoriesTable.tsx | Updated | Added the assets-count column in prototype order with formatted count and neutral `In use` (count > 0) or active `Unused` (count = 0) badge; kept prototype columns, wrapping description, created date `DD/MM/YYYY`, and inline edit/delete icon actions (How step 2) |
| frontend/src/features/categories/pages/CategoriesPage.tsx | Updated | Prototype `PageHeader` (title, subtitle, Add category), prototype card containing table and `PaginationControls` bar visible on every non-empty list and hidden when empty; preserved loading/error/empty states, URL sort/page behavior, and route/dialog wiring (How steps 2, 3, 6) |
| frontend/src/features/categories/components/CategoryDialog.tsx | Updated | Shared 460px modal shell with the three prototype fields in order, required markers, `0/100` counters for both names and `0/500` description counter with over-limit danger styling, per-field help text, per-field duplicate/limit errors, pinned general error alert, Cancel and submit actions; removed all `dir` attributes and kept product copy in both languages (How steps 4, 6) |
| frontend/src/features/categories/components/DeleteCategoryDialog.tsx | Updated | Prototype alert-dialog header with close button; shows the blocked warning alert with the category name and `assetCount` message and no destructive confirm before any request when `assetCount > 0`; shows the danger confirmation with name and consequences when zero; retains server `CATEGORY_IN_USE`, 404, and generic error handling (How steps 5, 6) |
| frontend/src/shared/i18n/locales/en/categories.json | Updated | Added `columns.assets`, `inUse`, `notInUse`, `delete.blocked`, plus earlier `close`, `tableCaption`, field hints, and counters (How steps 2, 4-6) |
| frontend/src/shared/i18n/locales/ar/categories.json | Updated | Arabic equivalents matching the English file (How steps 2, 4-6) |
| frontend/src/features/categories/pages/CategoriesPage.test.tsx | Updated | Assertions for six prototype columns in order, assets count values with neutral `In use` and active `Unused` badges, description wrapping, inline Edit/Delete actions, pagination on a single non-empty page and hidden when empty, pre-request blocked delete warning with count and no delete button, server 409 refusal fallback, Arabic labels/chevrons, and fixtures with `assetCount` (How steps 2, 5, 7) |
| frontend/src/features/categories/components/CategoryDialog.test.tsx | Updated | Assertions for field counters (`0/100`, `0/100`, `0/500`), per-field help text, absence of forced `dir` attributes, and fixture `assetCount` (How steps 4, 7) |
| frontend/src/features/categories/components/DeleteCategoryDialog.test.tsx | Updated | Added pre-request blocked warning test with count and no destructive confirm; retained unused confirmation, server 409 refusal, Arabic name, not-found, pending, and success tests (How steps 5, 7) |
| frontend/src/features/categories/api/categories.api.test.ts, frontend/src/features/categories/api/useCategoryQueries.test.tsx | Updated | Fixtures include `assetCount` for the expanded category response type (How step 7) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a System Admin opens the Categories page in Arabic and English, When compared with the approved prototype under [DS-040](../design-system/README.md#ds-040), Then the page header, table columns/order including the assets-count column with neutral `In use` badges for non-zero counts and active/green `Unused` badges for zero counts, description wrapping, edit/delete icon actions, and pagination match the prototype excluding demo-only elements. | `CategoriesPage.test.tsx > shows 10 of 25 bilingual categories with Riyadh dates and default newest-first sort` (six columns including Assets, count values and both badge variants); `renders Arabic labels and mirrored pagination chevrons`; `CategoriesTable.tsx` and `CategoriesPage.tsx` manual review against prototype Categories markup and CSS | Pass |
| 2 | Given a non-empty categories list, When the table renders, Then the prototype-styled pagination shows range line, page buttons, and previous/next in reading direction; Given zero categories, Then the empty state shows and pagination is hidden. | `CategoriesPage.test.tsx > keeps the pagination bar visible for a non-empty list with one page`; `shows the empty state without a table, range line, or pagination`; `shows 10 of 25 bilingual categories with Riyadh dates and default newest-first sort`; `shows numbered pages with ellipses for long lists`; `renders Arabic labels and mirrored pagination chevrons` | Pass |
| 3 | Given the Category create/edit dialog, When opened, Then it uses the 460px modal shell with the three fields in prototype order, required markers, `0/100`, `0/100`, `0/500` counters, help texts, per-language errors, and cancel/save actions. | `CategoryDialog.test.tsx > opens the create dialog with empty bilingual fields and optional description`; `blocks an empty submit with localized messages and focuses the Arabic name`; `rejects a 501-code-point description with the localized length message`; `maps CATEGORY_NAME_AR_TAKEN to the Arabic name field`; `maps CATEGORY_NAME_EN_TAKEN to the English name field on edit`; `shows an unexpected error, keeps entered values, and shows no toast`; `shows a busy submit and disabled controls while pending` | Pass |
| 4 | Given a category that is in use versus unused, When delete is requested, Then the blocked dialog shows the warning alert with the in-use asset count and no destructive confirm before any delete request, or the confirmation shows the danger state and destructive delete action, matching the prototype; a server `CATEGORY_IN_USE` refusal still shows the blocked warning with no destructive confirm. | `DeleteCategoryDialog.test.tsx > shows the pre-request blocked warning with the in-use count and no destructive confirm`; `shows the CATEGORY_IN_USE refusal, keeps the dialog open, and shows no toast`; `explains that assets including soft-deleted assets block deletion and no force delete exists`; `CategoriesPage.test.tsx > opens the pre-request blocked delete warning with the asset count and no destructive confirm`; `keeps the row and shows the CATEGORY_IN_USE refusal in the delete dialog`; `removes an unused category, refreshes the list, and clamps a page left out of range` | Pass |
| 5 | Given Arabic RTL and English LTR, When the Categories page and dialogs render, Then inputs and layout follow page direction with no forced `dir` attribute and no clipped controls at mobile widths. | `CategoryDialog.test.tsx > opens the create dialog with empty bilingual fields and optional description` (asserts no `dir` on the bilingual fields); `CategoriesPage.test.tsx > renders Arabic labels and mirrored pagination chevrons`; table container scrolls horizontally with `overflow-x-auto`; icon/close buttons keep the 44px `touch-hit-area` | Pass |
| 6 | Given the categories frontend and backend code, When typecheck, lint, format:check, tests, and build run, Then all pass. | Frontend: `npm run typecheck`; `npm run lint`; `npm run format:check`; `npm test -- src/features/categories`; `npm test`; `npm run build`. Backend: `npm run typecheck`; `npm run lint`; `npm run format:check`; `npm run test:categories` (with `TEST_DATABASE_URL` on `geowathiq_test`); `npm run build` | Pass — frontend typecheck, lint, format:check, scoped categories 7 files / 72 tests, full suite 74 files / 601 tests, and build pass; backend typecheck, lint, format:check, categories e2e 1 suite / 25 tests, and build pass |
| 7 | Given categories with active assets, soft-deleted assets, or no assets, When category list, options, create, or update responses are read, Then every category includes `assetCount` counting all assets in the category including soft-deleted assets (`0` for new or empty categories), and the OpenAPI document documents the field. | `categories.e2e-spec.ts > returns per-category assetCount including soft-deleted assets across list, options, and mutations`; `documents the category endpoints and DTOs in the OpenAPI document`; `expectCategoryShape` requires `assetCount` on every category response | Pass |

Commands run from `frontend/`: `npm run typecheck` -> passed; `npm run lint` -> passed; `npm run format:check` -> passed; `npm test -- src/features/categories` -> 7 files / 72 tests passed; `npm test` -> 74 files / 601 tests passed (one router test initially failed only while running alongside the backend test process, then passed alone and in the clean full-suite rerun); `npm run build` -> passed (`tsc -b && vite build`, existing main-chunk size warning only). Commands run from `backend/`: `npm run typecheck` -> passed; `npm run lint` -> passed; `npm run format:check` -> passed; `npm run build` -> passed; `npm run test:categories` with `TEST_DATABASE_URL` pointing at local PostgreSQL/PostGIS database `geowathiq_test` -> 1 suite / 25 tests passed (the earlier run without `TEST_DATABASE_URL` failed before executing tests because the suite requires that variable). Quality matrix ([TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md)): changed scope covers **Backend/API behavior without schema change** (categories module response field, DTO, and real-PostgreSQL integration tests) and **frontend behavior** (Categories page, table, dialogs, and locale copy); affected tests, strict type-checks, lint, format check, and builds ran for both packages before this record.

### Deviations
- An earlier 2026-12-18 delivery recorded count-free parity and deferred the assets-count column, count badges, and count-based blocked delete because the category API had no per-category asset count and [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md) counts soft-deleted assets. The 2026-12-19 [owner answer](../open-questions/ANSWERS-2026-12-19-task-033.md) expanded this task to include the backend `assetCount` field; the deferred parts are now delivered and no follow-up remains.
- The prior task text and approved prototype conflicted on count-badge colors; resolved per the 2026-12-19 answer by following the prototype ([DS-040](../design-system/README.md#ds-040)): neutral `In use` for `assetCount > 0`, active/green `Unused` for `assetCount = 0`.
- The blocked delete state is now driven before any request by `assetCount > 0`; a server `CATEGORY_IN_USE` refusal after opening an apparently unused category still switches to the blocked warning with no destructive confirm as a race safeguard and shows the generic in-use message because the 409 does not carry a count.
- The previous row Actions dropdown was replaced by inline edit/delete icon buttons to match the prototype; sort behavior, error mapping, validation, and mutation invalidation are unchanged.

### Follow-ups
- None.
