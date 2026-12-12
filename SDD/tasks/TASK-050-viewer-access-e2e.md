# TASK-050: Browser e2e for Viewer denial and read-only access

- **Status:** Ready
- **Date:** 2026-12-12
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-048](TASK-048-e2e-shared-support.md)
- **Blocked by:** None
- **Sources:** [PRD-001](../prds/PRD-001-user-roles-and-permissions.md), [PRD-002](../prds/PRD-002-admin-only-account-provisioning.md), [PRD-007](../prds/PRD-007-unauthorized-access-handling.md), [PRD-008](../prds/PRD-008-dashboard-visibility-admin-only.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [ARCH-033](../ARCHITECTURE.md#arch-033)
- **Touches:** `e2e/viewer-access.spec.ts`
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
