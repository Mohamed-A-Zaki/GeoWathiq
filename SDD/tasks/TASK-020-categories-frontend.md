# TASK-020: System Admins can manage categories from the categories screen

- **Status:** Ready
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
