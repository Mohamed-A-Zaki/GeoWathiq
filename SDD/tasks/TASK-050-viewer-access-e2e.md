# TASK-050: Browser e2e for Viewer denial and read-only access

- **Status:** Done
- **Date:** 2026-12-12
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-048](TASK-048-e2e-shared-support.md)
- **Blocked by:** None
- **Sources:** [PRD-001](../prds/PRD-001-user-roles-and-permissions.md), [PRD-002](../prds/PRD-002-admin-only-account-provisioning.md), [PRD-007](../prds/PRD-007-unauthorized-access-handling.md), [PRD-008](../prds/PRD-008-dashboard-visibility-admin-only.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [ARCH-033](../ARCHITECTURE.md#arch-033)
- **Touches:** `e2e/viewer-access.spec.ts`, `e2e/support/auth.ts`, `e2e/auth-smoke.spec.ts`
- **Thread:** None
- **Issue:** [#56](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/56)

## What
A browser e2e spec proves a Viewer can browse assets and the map but cannot see admin navigation, open admin screens, or write through the API.

**Out of scope:** The admin's own user-management flows ([TASK-051](TASK-051-user-management-e2e.md)); backend guard unit and Supertest coverage; responsive/mobile navigation.

## Why
[PRD-001](../prds/PRD-001-user-roles-and-permissions.md) gives Viewers read-only access, [PRD-007](../prds/PRD-007-unauthorized-access-handling.md) requires a clear denial page, and [PRD-008](../prds/PRD-008-dashboard-visibility-admin-only.md) hides the dashboard from Viewers. The current Playwright smoke checks only `/users`; it does not prove the missing admin navigation, the other guarded routes, hidden write controls, or API-level denials.

## How
1. Create `e2e/viewer-access.spec.ts` with `useEnglish(page)` in `test.beforeEach`, and `const cleanup = createCleanup()` per test.
2. Sign in as the admin, then use `api(page)` to create a unique category, a unique asset in it (with `photoFile()` and coordinates), and a Viewer account with a known password; track all three IDs and sign out.
3. Sign in as the Viewer. Assert `Assets` and `Map` navigation links are visible, and `Users`, `Categories`, and `Dashboard` are absent. Open `/assets` and assert there is no `Add asset` button and no per-row `Edit` or `Delete` action.
4. Go to `/users`, `/categories`, and `/dashboard`; each must end at `/403` with the `Not authorized` heading. Go to `/assets/new` and `/assets/<created-id>/edit`; both must end at `/403` as well.
5. With the Viewer cookie, use `api(page)` to attempt `POST /asset-categories`, `POST /assets` (multipart), `PATCH /assets/<created-id>`, `DELETE /assets/<created-id>`, `POST /users`, and `GET /dashboard/summary`; each must return 403.
6. In `finally`, call `cleanup.run(page)`; it re-authenticates as the admin and deletes the asset, category, and Viewer, so the spec also works after the Viewer session.
7. Run `npx playwright test e2e/viewer-access.spec.ts` and then `npm run test:e2e`.

## Acceptance criteria
- **Given** a signed-in Viewer, **When** the shell renders, **Then** `Assets` and `Map` are present and `Users`, `Categories`, and `Dashboard` are absent.
- **Given** a Viewer, **When** they open `/users`, `/categories`, `/dashboard`, `/assets/new`, or an asset edit URL directly, **Then** the app shows `/403` with the `Not authorized` heading.
- **Given** a Viewer on `/assets`, **When** the list renders, **Then** there is no `Add asset` button and no `Edit` or `Delete` row action.
- **Given** a Viewer session, **When** create, update, delete, and dashboard API calls are attempted, **Then** every attempt returns 403.
- **Given** the spec finishes or fails, **When** cleanup runs, **Then** the temporary Viewer, asset, category, and photo are removed.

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
| e2e/viewer-access.spec.ts | Created | One end-to-end scenario covering Viewer navigation, admin-route denial, read-only asset list, and API 403 responses (How steps 1-6) |
| e2e/support/auth.ts | Updated | Sign-in/change-password labels match the new required marker via anchored regex (compatibility fix) |
| e2e/auth-smoke.spec.ts | Updated | Existing smoke uses the same relaxed labels so the full suite keeps passing (compatibility fix) |
| SDD/tasks/TASK-050-viewer-access-e2e.md | Updated | Status, Touches, and this record |
| SDD/tasks/README.md | Updated | Task status |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a signed-in Viewer, when the shell renders, then Assets and Map are present and Users, Categories, and Dashboard are absent | `npm run test:e2e -- e2e/viewer-access.spec.ts` -> navigation assertions scoped to `Main navigation` | Pass |
| 2 | Given a Viewer, when they open `/users`, `/categories`, `/dashboard`, `/assets/new`, or an edit URL, then `/403` shows `Not authorized` | Same test -> direct-route loop for all five URLs | Pass |
| 3 | Given a Viewer on `/assets`, when the list renders, then there is no Add asset button and no Edit/Delete row action | Same test -> created asset visible, then Add asset link, Actions button, and Edit/Delete menu items have count 0 | Pass |
| 4 | Given a Viewer session, when create, update, delete, and dashboard API calls are attempted, then every attempt returns 403 | Same test -> raw cookie-sharing requests for category create, asset create/update/delete, user create, and dashboard summary all returned 403 | Pass |
| 5 | Given the spec finishes or fails, when cleanup runs, then the temporary Viewer, asset, category, and photo are removed | Same test -> `cleanup.run(page)` in `finally`, then admin API confirmed the category, asset (and therefore its photo), and Viewer are gone | Pass |

Commands run: `npm run test:e2e -- e2e/viewer-access.spec.ts` -> 1 passed; `npm run test:e2e` -> 6 passed. An initial run failed in `signInAsAdmin` because an in-flight [TASK-060](TASK-060-reusable-form-controls-and-focus.md) required-marker change made the exact `Email` label `Email *`; the selector fix above resolved it.

### Deviations
- The task's Touches was widened to `e2e/support/auth.ts` and `e2e/auth-smoke.spec.ts` because the parallel required-marker UI change broke exact `getByLabel` matching in the shared helper and the existing smoke test. Only selectors changed; no production code was touched.
- `npx playwright ...` remains unusable in this environment; `npm run test:e2e -- <spec>` is the working equivalent and loads the env files.

### Follow-ups
- The required-marker UI change belongs to another in-flight task; coordinate its final verification with this test-selector update.
