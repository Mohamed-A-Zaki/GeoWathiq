# TASK-021: Build System Admin category management screens with bilingual forms, per-language duplicate errors, and in-use delete prevention

- **Status:** Not approved
- **Date:** 2026-12-16
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Build
- **Depends on:** [TASK-003](TASK-003-frontend-platform-foundation.md), [TASK-006](TASK-006-bilingual-app-shell-rtl.md), [TASK-007](TASK-007-signin-and-route-guards-frontend.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md), [TASK-011](TASK-011-categories-backend.md)
- **Blocked by:** Q1 task-planning approval not recorded; Product Design / linked DS visual approval not recorded; dependencies not Done: [TASK-003](TASK-003-frontend-platform-foundation.md), [TASK-006](TASK-006-bilingual-app-shell-rtl.md), [TASK-007](TASK-007-signin-and-route-guards-frontend.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md), [TASK-011](TASK-011-categories-backend.md) (see [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md))
- **Sources:** [PRD-001](../prds/PRD-001-user-roles-and-permissions.md), [PRD-002](../prds/PRD-002-admin-only-account-provisioning.md), [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-007](../prds/PRD-007-unauthorized-access-handling.md), [PRD-015](../prds/PRD-015-asset-category-management.md), [PRD-016](../prds/PRD-016-category-fields-and-uniqueness.md), [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [PRD-041](../prds/PRD-041-supported-browsers.md), [PRD-042](../prds/PRD-042-date-display-and-timezone.md), [PRD-043](../prds/PRD-043-initial-category-data.md), [PRD-045](../prds/PRD-045-soft-deleted-asset-retention.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [TDR-002](../tdrs/TDR-002-react-vite-spa.md), [TDR-003](../tdrs/TDR-003-tailwind-v4.md), [TDR-004](../tdrs/TDR-004-shadcn-ui.md), [TDR-005](../tdrs/TDR-005-zustand.md), [TDR-006](../tdrs/TDR-006-tanstack-query.md), [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [TDR-021](../tdrs/TDR-021-lint-format-eslint-prettier.md), [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md), [ARCH-001](../ARCHITECTURE.md#arch-001), [ARCH-004](../ARCHITECTURE.md#arch-004), [ARCH-006](../ARCHITECTURE.md#arch-006), [ARCH-008](../ARCHITECTURE.md#arch-008), [ARCH-010](../ARCHITECTURE.md#arch-010), [ARCH-011](../ARCHITECTURE.md#arch-011), [ARCH-020](../ARCHITECTURE.md#arch-020), [ARCH-021](../ARCHITECTURE.md#arch-021), [ARCH-022](../ARCHITECTURE.md#arch-022), [ARCH-023](../ARCHITECTURE.md#arch-023), [ARCH-025](../ARCHITECTURE.md#arch-025), [ARCH-028](../ARCHITECTURE.md#arch-028), [ARCH-030](../ARCHITECTURE.md#arch-030), [ARCH-031](../ARCHITECTURE.md#arch-031), [ARCH-032](../ARCHITECTURE.md#arch-032), [ARCH-036](../ARCHITECTURE.md#arch-036), [ARCH-037](../ARCHITECTURE.md#arch-037), [ARCH-039](../ARCHITECTURE.md#arch-039), [ARCH-041](../ARCHITECTURE.md#arch-041), [DB-009](../DATABASE.md#db-009), [DB-010](../DATABASE.md#db-010), [DB-012](../DATABASE.md#db-012), [DB-017](../DATABASE.md#db-017), [DS-010](../design-system/README.md#ds-010), [DS-012](../design-system/README.md#ds-012), [DS-017](../design-system/README.md#ds-017), [DS-018](../design-system/README.md#ds-018), [DS-022](../design-system/README.md#ds-022), [DS-023](../design-system/README.md#ds-023), [DS-025](../design-system/README.md#ds-025), [DS-026](../design-system/README.md#ds-026), [DS-027](../design-system/README.md#ds-027), [DS-028](../design-system/README.md#ds-028), [DS-030](../design-system/README.md#ds-030), [DS-035](../design-system/README.md#ds-035), [DS-036](../design-system/README.md#ds-036), [DS-037](../design-system/README.md#ds-037), [DS-038](../design-system/README.md#ds-038), [DS-039](../design-system/README.md#ds-039)
- **Touches:** frontend/src/features/categories, frontend/src/shared/i18n/locales/ar/categories.json, frontend/src/shared/i18n/locales/en/categories.json
- **Thread:** None

## What

Create the System Admin-only Categories screen with a bilingual paginated list, create/edit dialogs for Arabic and English names and optional description, localized duplicate errors per language, and a delete flow that blocks while any asset including soft-deleted assets uses the category.

**Out of scope:** Backend category endpoints and uniqueness/in-use enforcement ([TASK-011](TASK-011-categories-backend.md)), initial seeded categories ([TASK-010](TASK-010-bootstrap-and-demo-seeds.md)), and category selection inside the asset form ([TASK-016](TASK-016-asset-form-frontend.md)).

## Why

[PRD-015](../prds/PRD-015-asset-category-management.md) and [PRD-016](../prds/PRD-016-category-fields-and-uniqueness.md) require manageable categories with required Arabic and English names and an optional description; [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md) blocks deletion while any asset uses the category; [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md) fixes pagination/sorting; [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md)/005/041/042 require bilingual responsive admin UI and Riyadh dates.

## How

1. Export a `/categories` route manifest under `frontend/src/features/categories/` restricted to `system_admin`, consumed by the feature-manifest router from [TASK-007](TASK-007-signin-and-route-guards-frontend.md); Viewers see the shared localized not-authorized view.
2. Add API hooks in `frontend/src/features/categories/api/` for list (`page`, `lang`, `sort=name|created_at`, `order`), complete options, create, update, and delete; after any mutation invalidate categories list/options, dashboard summary, and asset queries whose responses embed category names, and map error-envelope field details to the corresponding dialog fields.
3. Build `CategoriesPage` with a responsive table showing Arabic name, English name, optional description (truncated with accessible full text), and row actions; use shared sortable headers for active-language name and created date (default created date descending) and shared pagination (`pageSize` 10, range line, numbered pages with ellipses, previous/next following reading direction), passing `lang` from the active UI language; show loading, error with retry, empty, and clamped out-of-range page.
4. Create the create/edit dialog with required Arabic name (trimmed 1–100 code points), required English name (trimmed 1–100 code points), and optional description (trimmed up to 500 code points, empty submitted as null/omitted); mirror [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md) validation, keep both names as user-entered with no auto-translation, and map `CATEGORY_NAME_AR_REQUIRED/LENGTH/TAKEN` to the Arabic field and `CATEGORY_NAME_EN_REQUIRED/LENGTH/TAKEN` to the English field.
5. Implement delete confirmation that explains assets including soft-deleted assets still using the category prevent deletion and no force-delete exists; on confirm call `DELETE`, and on 409 `CATEGORY_IN_USE` show the localized message while keeping the row; on 204 remove the row, invalidate affected queries, and handle a page that becomes out of range by refetching the clamped page.
6. Ensure dialogs are keyboard accessible, focus returns to the trigger on close, buttons show busy state, unexpected errors preserve entered values, and no category name or description is silently truncated; add Vitest/RTL tests for list/sort/lang/pagination, Arabic/English name boundary validation, description empty-to-null and 500/501 limits, per-language duplicate mapping, blocked delete for in-use category, successful unused delete, page clamp after delete, empty/loading/error states, RTL, and Viewer guard.

## Acceptance criteria

- **Given** a System Admin visits `/categories`, **When** the list loads, **Then** Arabic and English names and optional descriptions show with 10 rows per page, default newest created first, sortable by active-language name and created date with reading-direction pagination; **Given** a Viewer, **Then** the localized not-authorized view appears.
- **Given** the create dialog, **When** both names are valid and description is empty, **Then** creation succeeds with `nameAr`, `nameEn`, and a null/empty description and the list refreshes; **When** either required name is whitespace only or over 100 code points, **Then** localized field validation blocks submission.
- **Given** a 500-code-point description, **When** saved, **Then** it passes; **Given** 501 code points, **Then** a localized length message blocks submission; neither name is auto-translated or overwritten from the other language.
- **Given** a duplicate Arabic name or an English name that duplicates another category ignoring case or surrounding spaces, **When** the server returns 409, **Then** the error displays on the matching Arabic or English field with the localized duplicate message.
- **Given** a category used by an active asset or only by a soft-deleted asset, **When** delete is confirmed, **Then** the server's `CATEGORY_IN_USE` response is shown in the dialog/notice and the category remains listed.
- **Given** an unused category, **When** delete is confirmed, **Then** it disappears from the list and from subsequent category options requests, affected queries refresh, and a page beyond the new last page clamps to the last page.
- **Given** a rename succeeds, **When** lists and dashboard reload, **Then** categories, dashboard summary, and asset data using the new name are refreshed without stale labels.
- **Given** the categories screen code, **When** type-check, lint, build, and Vitest tests run, **Then** all pass.

## Blockers

- Q1 task-planning approval not recorded: the 2026-12-16 [Engineering Planning & Technical Specifications approval](../open-questions/APPROVALS-2026-12-16.md) covers the technical design package; it does not approve this task's execution decision, so the task remains `Not approved`.
- Product Design visual approval not recorded: the linked design-system decisions remain `Not approved` until the client records written visual approval ([product-design/README.md](../product-design/README.md)).
- Dependencies not Done: [TASK-003](TASK-003-frontend-platform-foundation.md), [TASK-006](TASK-006-bilingual-app-shell-rtl.md), [TASK-007](TASK-007-signin-and-route-guards-frontend.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md), [TASK-011](TASK-011-categories-backend.md) (currently `Not approved`); a task starts only after its dependencies are `Done`.

## Open questions

- Should TASK-021 be executed as planned in the approved Engineering Planning package? : recommended: proceed as planned with option A (see Planning decisions)

## Planning decisions

**Q1:** Should TASK-021 be executed as planned in the approved Engineering Planning package?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned using the approved Engineering Planning package, stack, and scope | ✅ | |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | ✅ |

**Outcome:** Not approved: Not decided yet; recommended option A.

## Spec changes

None
