# TASK-052: Browser e2e for category create, edit, uniqueness, and in-use deletion

- **Status:** Done
- **Date:** 2026-12-12
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Build
- **Depends on:** [TASK-048](TASK-048-e2e-shared-support.md)
- **Blocked by:** None
- **Sources:** [PRD-015](../prds/PRD-015-asset-category-management.md), [PRD-016](../prds/PRD-016-asset-category-fields-and-uniqueness.md), [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [ARCH-033](../ARCHITECTURE.md#arch-033)
- **Touches:** `e2e/categories.spec.ts`
- **Thread:** None
- **Issue:** [#58](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/58)

## What
A browser e2e spec proves an admin can create, edit, and delete a category, that duplicate names are rejected, and that a category with assets cannot be deleted.

**Out of scope:** Asset registration itself ([TASK-053](TASK-053-asset-registration-e2e.md)); backend-only category tests; category search or pagination (not in the PRDs).

## Why
[PRD-015](../prds/PRD-015-asset-category-management.md) requires admin category management, [PRD-016](../prds/PRD-016-asset-category-fields-and-uniqueness.md) requires a unique name, and [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md) refuses deleting a category that still has assets. The backend and Vitest suites cover these rules, but no browser spec proves the dialogs show the duplicate-name and in-use errors without closing.

**Follow-up:** [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md) adds pagination and sorting to the categories list; [TASK-075](TASK-075-category-options-feed.md) moves the e2e category helper to the complete options feed, and [TASK-079](TASK-079-categories-list-pagination-e2e.md) adds the pagination browser spec. The CRUD coverage here stays as recorded.

## How
1. Create `e2e/categories.spec.ts` with `useEnglish(page)` in `test.beforeEach` and `const cleanup = createCleanup()` per test.
2. Sign in as the admin and open `/categories`. Create a category through `Add category` with a unique name and a description; submit `Create category` and expect the row with the name and description.
3. Attempt the same name again through `Add category`; submit and expect the `A category with this name already exists.` message while the dialog stays open; cancel.
4. Edit the row: `Actions` -> `Edit`, change the name and description, save `Save changes`, and expect the updated values. Read `GET /asset-categories` through `api(page)` and track the category ID.
5. Create a unique asset in that category through `api(page)` with `photoFile()` and track its ID. Open the category's `Actions` -> `Delete`, confirm, and expect `This category still has assets and cannot be deleted.` while the catalog row and dialog state remain; cancel.
6. Delete the asset through `api(page)`, then repeat `Actions` -> `Delete` -> confirm and expect the row to disappear.
7. In `finally`, call `cleanup.run(page)`. Run `npx playwright test e2e/categories.spec.ts` and then `npm run test:e2e`.

## Acceptance criteria
- **Given** an admin creates a category with a name and description, **When** the dialog is submitted, **Then** the category row appears with those values.
- **Given** a category name already exists, **When** the admin submits the same name, **Then** the dialog shows `A category with this name already exists.` and stays open.
- **Given** an existing category, **When** the admin edits its name and description, **Then** the row shows the updated values.
- **Given** a category still has an asset, **When** the admin confirms deletion, **Then** the dialog shows `This category still has assets and cannot be deleted.` and the row remains.
- **Given** the category has no assets, **When** the admin confirms deletion, **Then** the row disappears.
- **Given** the spec finishes or fails, **When** cleanup runs, **Then** the temporary asset, photo, and category are removed.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Derived from the approved e2e coverage decision recorded in [TASK-048](TASK-048-e2e-shared-support.md) and the Approved specs in Sources; no new options were offered for this task.

## Spec changes
None.

## Implementation record

- **Started:** 2026-12-12
- **Finished:** 2026-12-12
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| e2e/categories.spec.ts | Created | One browser scenario covering create, duplicate name, edit, in-use deletion refusal, asset deletion, and successful category deletion (How steps 1-7) |
| SDD/tasks/TASK-052-categories-e2e.md | Updated | Status and this record |
| SDD/tasks/README.md | Updated | Task status |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given an admin creates a category with a name and description, when the dialog is submitted, then the category row appears with those values | `npm run test:e2e -- e2e/categories.spec.ts` -> `Add category` submitted, row and description visible | Pass |
| 2 | Given a category name already exists, when the admin submits the same name, then the dialog shows `A category with this name already exists.` and stays open | Same spec -> second create attempt shows the duplicate message and remains open before `Cancel` | Pass |
| 3 | Given an existing category, when the admin edits its name and description, then the row shows the updated values | Same spec -> `Actions` -> `Edit`, `Save changes`, updated name and description visible | Pass |
| 4 | Given a category still has an asset, when the admin confirms deletion, then the dialog shows `This category still has assets and cannot be deleted.` and the row remains | Same spec -> asset created through `api(page)` with `photoFile()`, delete refused, `Cancel`, row still present | Pass |
| 5 | Given the category has no assets, when the admin confirms deletion, then the row disappears | Same spec -> asset deleted through `api(page)`, confirmed delete, row count 0 | Pass |
| 6 | Given the spec finishes or fails, when cleanup runs, then the temporary asset, photo, and category are removed | `cleanup.run(page)` in `finally`; the post-run API check confirms the category and asset are absent (the already-deleted records return expected 404s during cleanup) | Pass |

Commands run: `npm run test:e2e -- e2e/categories.spec.ts` -> 1 passed; `npm run test:e2e` -> 9 passed.

### Deviations
- `npx playwright ...` remains unusable in this environment; `npm run test:e2e -- <spec>` is the working equivalent and loads the env files.

### Follow-ups
- None.
