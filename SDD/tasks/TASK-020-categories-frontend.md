# TASK-020: System Admins can manage categories from the categories screen

- **Status:** Done
- **Date:** 2026-12-11
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Build
- **Depends on:** [TASK-015](TASK-015-app-shell-and-role-navigation.md), [TASK-019](TASK-019-categories-backend.md)
- **Blocked by:** None
- **Sources:** [PRD-015](../prds/PRD-015-asset-category-management.md), [PRD-016](../prds/PRD-016-asset-category-fields-and-uniqueness.md), [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md), [DS-016](../design-system/README.md#ds-016), [ARCH-023](../ARCHITECTURE.md#arch-023)
- **Touches:** `frontend/src/features/categories/`, `frontend/src/app/router.tsx`, `frontend/src/shared/i18n/locales/`
- **Thread:** None
- **Issue:** [#24](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/24)

## What
The categories screen lists categories and lets a System Admin create, rename, describe, and delete them with the in-use refusal shown.

**Out of scope:** the category API rules ([TASK-019](TASK-019-categories-backend.md)) and the asset form's category selector ([TASK-029](TASK-029-asset-form.md)).

## Why
[PRD-015](../prds/PRD-015-asset-category-management.md)/[PRD-016](../prds/PRD-016-asset-category-fields-and-uniqueness.md) define the fields and uniqueness, and [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md) defines the refusal. The categories feature path is fixed by [ARCH-023](../ARCHITECTURE.md#arch-023); without a screen, admins cannot maintain the taxonomy the asset form depends on.

**Follow-up:** [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md) changes this screen from a full alphabetical list to a 10-row newest-first page with name and created-date sorting; [TASK-077](TASK-077-categories-list-pagination-frontend.md) implements it. The management rules in this task stay as recorded.

## How
1. Create `frontend/src/features/categories/` with a public `index.ts`, `api/` hooks (`useCategories`, `useCreateCategory`, `useUpdateCategory`, `useDeleteCategory`), and types.
2. Build `pages/CategoriesPage.tsx` with a TanStack Table of name, description, and a trailing actions menu; include loading, empty, and error states.
3. Add a create/edit dialog with the shadcn form (name required, description optional), a delete AlertDialog showing the category name, and inline messages for `CATEGORY_NAME_TAKEN` and `CATEGORY_IN_USE`.
4. Add the `/categories` route behind the admin guard and the `categories` translation namespace; the nav link is already admin-only.
5. Ensure a Viewer cannot reach the page and the server remains the authority.

## Acceptance criteria
- **Given** a System Admin on `/categories`, **When** the page loads, **Then** the categories appear alphabetically with their descriptions.
- **Given** a unique name, **When** the admin creates a category, **Then** it appears in the table without a reload.
- **Given** a duplicate name, **When** the admin saves, **Then** the inline `CATEGORY_NAME_TAKEN` message appears and the dialog stays open.
- **Given** a category with assets, **When** the admin confirms deletion, **Then** the `CATEGORY_IN_USE` message appears and the row remains.
- **Given** a Viewer, **When** `/categories` is opened, **Then** the page is not shown and direct API calls are rejected.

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
| `frontend/src/features/categories/types.ts` | Created | `Category`, create/update payloads ([PRD-015](../prds/PRD-015-asset-category-management.md), [PRD-016](../prds/PRD-016-asset-category-fields-and-uniqueness.md)) |
| `frontend/src/features/categories/api/categories.keys.ts` | Created | Stable TanStack Query keys for the categories list |
| `frontend/src/features/categories/api/categories.api.ts` | Created | `GET/POST /asset-categories`, `PATCH /asset-categories/:id`, `DELETE /asset-categories/:id` through the shared client (How step 1) |
| `frontend/src/features/categories/api/useCategories.ts` | Created | List query with loading/error states (How step 1, [ARCH-032](../ARCHITECTURE.md#arch-032)) |
| `frontend/src/features/categories/api/useCreateCategory.ts` | Created | Create mutation and list invalidation (How step 1) |
| `frontend/src/features/categories/api/useUpdateCategory.ts` | Created | Rename/description mutation and list invalidation (How step 1) |
| `frontend/src/features/categories/api/useDeleteCategory.ts` | Created | Delete mutation and list invalidation (How step 1) |
| `frontend/src/features/categories/errorMessages.ts` | Created | Maps `CATEGORY_NAME_TAKEN`, `CATEGORY_IN_USE`, `CATEGORY_NOT_FOUND`, and unknown failures to message keys ([PRD-016](../prds/PRD-016-asset-category-fields-and-uniqueness.md), [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md)) |
| `frontend/src/features/categories/components/CategoriesTable.tsx` | Created | TanStack Table of name, description, and a trailing actions menu, plus a loading skeleton (How step 2, [DS-016](../design-system/README.md#ds-016)) |
| `frontend/src/features/categories/components/CategoryDialog.tsx` | Created | Shared create/edit dialog with name required and description optional; duplicate name goes inline on the name field and the dialog stays open (How step 3) |
| `frontend/src/features/categories/components/DeleteCategoryDialog.tsx` | Created | Destructive AlertDialog that names the category and shows `CATEGORY_IN_USE` inline while keeping the row (How step 3, [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md)) |
| `frontend/src/features/categories/pages/CategoriesPage.tsx` | Created | Page with loading, empty, and error states plus the create/edit/delete dialogs (How steps 2-4) |
| `frontend/src/features/categories/index.ts` | Created | Public feature export ([ARCH-023](../ARCHITECTURE.md#arch-023)) |
| `frontend/src/app/router.tsx` | Modified | Added `/categories` behind `SystemAdminRoute`, so a Viewer is sent to `/403` (How steps 4-5) |
| `frontend/src/shared/i18n/index.ts` | Modified | Registered the `categories` namespace and its Arabic/English resources (How step 4; deviation approved by the user) |
| `frontend/src/shared/i18n/locales/en/categories.json` | Created | English categories title, columns, fields, dialogs, validation, and error strings |
| `frontend/src/shared/i18n/locales/ar/categories.json` | Created | Arabic categories strings ([PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md)) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a System Admin on `/categories`, When the page loads, Then the categories appear alphabetically with their descriptions | Temporary Playwright harness: after a reload the table order equalled `GET /api/v1/asset-categories` (server name-ascending order), `TASK-020 <ts> Aaa` appeared before `TASK-020 <ts> Zzz`, and both descriptions were visible | Pass |
| 2 | Given a unique name, When the admin creates a category, Then it appears in the table without a reload | Same harness: creating `TASK-020 <ts> Aaa` detached the dialog and the new row appeared from the invalidated query | Pass |
| 3 | Given a duplicate name, When the admin saves, Then the inline `CATEGORY_NAME_TAKEN` message appears and the dialog stays open | Same harness: re-submitting the `Aaa` name showed `A category with this name already exists.` inside the still-open dialog and added no row | Pass |
| 4 | Given a category with assets, When the admin confirms deletion, Then the `CATEGORY_IN_USE` message appears and the row remains | Same harness: after inserting an asset for the category, confirming delete showed `This category still has assets and cannot be deleted.`; after closing, the row was still present and the database row still existed. After deleting the asset, the category deleted successfully | Pass |
| 5 | Given a Viewer, When `/categories` is opened, Then the page is not shown and direct API calls are rejected | Same harness: the Viewer had no `Categories` nav link, opening `/categories` landed on `/403` with no `Add category` button, and `POST /api/v1/asset-categories` returned 403 `NOT_AUTHORIZED` | Pass |

Extra coverage: editing a category renamed it and updated its description (How step 3/What).

Commands run:
- `frontend`: `yarn typecheck` -> pass.
- `frontend`: `yarn lint` -> pass.
- `frontend`: `yarn prettier --write` on the four flagged categories files -> formatted.
- `frontend`: `yarn format:check` -> the categories files pass; only `src/features/auth/pages/LoginPage.test.tsx` (concurrent [TASK-018](TASK-018-test-foundations-and-auth-smoke.md) work) still fails, and it is outside this task.
- `frontend`: `yarn build` -> pass (existing >500 kB chunk warning remains).
- `backend`: `yarn test:e2e --runInBand categories` -> 1 suite, 12 tests passed (server authority for create, duplicate, edit, delete, in-use, and Viewer denial).
- Temporary Playwright harness against the running API and Vite dev server -> all checks passed; test categories/assets/viewer were removed and the seeded admin row was restored.

### Deviations
- **`shared/i18n/index.ts` added to Touches (user choice):** registering the `categories` namespace requires editing the i18n entry point, which the task's Touches did not list.

  | # | Option | Recommended | Your choice |
  |---|---|---|---|
  | A | Add the namespace and edit `shared/i18n/index.ts` | Yes | Yes |
  | B | Put category strings in the existing `common` namespace |  |  |
  | C | Not decided yet |  |  |
- **One shared create/edit dialog:** How step 3 says "a create/edit dialog", so `CategoryDialog` serves both modes instead of two components.
- **Blank description:** a category without a description renders an empty cell rather than a placeholder, satisfying [PRD-016](../prds/PRD-016-asset-category-fields-and-uniqueness.md) ("shows only its name without error").
- **Verification harness not committed:** the Playwright check is a temporary file outside the repo; the task's How did not call for frontend tests and [TASK-018](TASK-018-test-foundations-and-auth-smoke.md) still owns the test foundations.

### Follow-ups
- [TASK-018](TASK-018-test-foundations-and-auth-smoke.md) should add the permanent frontend test setup; the categories screen currently has only the temporary Playwright harness.
- [TASK-025](TASK-025-assets-api-hooks.md), [TASK-026](TASK-026-shared-asset-filter-bar.md), and [TASK-029](TASK-029-asset-form.md) list [TASK-020](TASK-020-categories-frontend.md) as a dependency; they still need their other dependencies before their execution gate passes.
