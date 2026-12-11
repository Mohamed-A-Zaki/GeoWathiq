# TASK-015: The signed-in app has a shell with role-filtered navigation

- **Status:** Done
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-014](TASK-014-login-session-and-route-guard.md)
- **Blocked by:** None
- **Sources:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-007](../prds/PRD-007-unauthorized-access-handling.md), [PRD-008](../prds/PRD-008-dashboard-visibility-admin-only.md), [TDR-005](../tdrs/TDR-005-zustand.md), [ARCH-004](../ARCHITECTURE.md#arch-004), [ARCH-006](../ARCHITECTURE.md#arch-006), [ARCH-010](../ARCHITECTURE.md#arch-010), [ARCH-031](../ARCHITECTURE.md#arch-031), [ARCH-032](../ARCHITECTURE.md#arch-032)
- **Touches:** `frontend/src/app/layouts/`, `frontend/src/app/pages/`, `frontend/src/app/router.tsx`, `frontend/src/features/auth/`, `frontend/src/shared/i18n/locales/`
- **Thread:** None
- **Issue:** [#19](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/19)

## What
Authenticated users get a responsive app shell with a header, sidebar, language switch, account menu, and navigation filtered by role.

**Out of scope:** the feature pages behind the navigation (their feature tasks) and the admin-only dashboard route guard ([TASK-035](TASK-035-dashboard-frontend.md)).

## Why
[PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md) and [PRD-008](../prds/PRD-008-dashboard-visibility-admin-only.md) determine the visible navigation for each role, [PRD-005](../prds/PRD-005-responsive-web-access.md) requires the shell to work on desktop and mobile browsers, and [PRD-007](../prds/PRD-007-unauthorized-access-handling.md) requires hidden admin actions to still be server-protected. [ARCH-004](../ARCHITECTURE.md#arch-004) fixes the frontend layers and [ARCH-031](../ARCHITECTURE.md#arch-031) the router. [TDR-005](../tdrs/TDR-005-zustand.md) supplies the session used by the shell.

## How
1. Create `frontend/src/app/layouts/AppShell.tsx` with the compact header (`layout.header.height`), sidebar (`layout.sidebar.width`), brand, language switch, and account dropdown showing the user name and role.
2. Add role-filtered navigation: Assets and Map for both roles; Users, Categories, and Dashboard for System Admins only. Hidden links are not the security boundary; server guards remain authoritative.
3. Add a real home page at `/` with a welcome, the user's role, and links to the visible sections; keep `/403`.
4. Add sign-out in the account menu: call the logout mutation, clear the session store, and route to `/login`.
5. Implement the mobile behavior: sidebar collapses to a Sheet, focus is trapped, and the current route is marked with `aria-current`; use logical positions for RTL.
6. Add shell/nav translation keys and keep the route additions for feature pages in their own tasks.

## Acceptance criteria
- **Given** a signed-in System Admin, **When** the shell renders, **Then** Assets, Map, Users, Categories, and Dashboard links are visible.
- **Given** a signed-in Viewer, **When** the shell renders, **Then** Assets and Map are visible and Users, Categories, and Dashboard are not.
- **Given** a small viewport, **When** the menu is opened, **Then** the sidebar becomes a keyboard-operable Sheet that closes with Escape.
- **Given** a desktop browser and a mobile browser, **When** the signed-in shell renders, **Then** the content and navigation remain usable at both sizes.
- **Given** the account menu, **When** sign-out is chosen, **Then** the session is cleared and `/login` is shown.
- **Given** Arabic, **When** the shell renders, **Then** the sidebar is on the inline-start side and the layout uses logical spacing.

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
| `frontend/src/app/layouts/AppShell.tsx` | Created | Responsive shell: header, role-filtered sidebar, language switch, account menu with sign-out, mobile Sheet, skip link (How steps 1, 2, 4, 5) |
| `frontend/src/app/layouts/navigation.ts` | Created | Navigation model and role filter; links to Assets, Map, Users, Categories, and Dashboard (How step 2) |
| `frontend/src/app/pages/HomePage.tsx` | Rewritten | Real home with welcome, localized role, and links to the visible sections (How step 3) |
| `frontend/src/app/router.tsx` | Modified | Protected layout route rendering `AppShell` with the home index route (How step 1) |
| `frontend/src/shared/i18n/locales/en/common.json` | Modified | Shell, navigation, account, role, and home strings (How step 6) |
| `frontend/src/shared/i18n/locales/ar/common.json` | Modified | Arabic shell, navigation, account, role, and home strings (How step 6; [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md)) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a signed-in System Admin, When the shell renders, Then Assets, Map, Users, Categories, and Dashboard links are visible | Temporary Playwright harness (5/5 passed), System Admin test: all five links plus Home visible; account menu showed `Shell Admin` and `مدير النظام` | Pass |
| 2 | Given a signed-in Viewer, When the shell renders, Then Assets and Map are visible and Users, Categories, and Dashboard are not | Same harness, Viewer test: Assets and Map visible; Users, Categories, and Dashboard link count 0; role badge `مستخدم الاستعراض` | Pass |
| 3 | Given a small viewport, When the menu is opened, Then the sidebar becomes a keyboard-operable Sheet that closes with Escape | Same harness, 390×844 test: aside hidden, menu opened the `dialog`, 8 Tab presses kept focus inside, Escape closed it | Pass |
| 4 | Given a desktop browser and a mobile browser, When the signed-in shell renders, Then the content and navigation remain usable at both sizes | Same harness: desktop 1280×800 and mobile 390×844 runs; `scrollWidth` never exceeded the viewport; navigation and content visible at both sizes | Pass |
| 5 | Given the account menu, When sign-out is chosen, Then the session is cleared and `/login` is shown | Same harness: sign-out reached `/login`; `/auth/me` then returned 401 | Pass |
| 6 | Given Arabic, When the shell renders, Then the sidebar is on the inline-start side and the layout uses logical spacing | Same harness: `html[dir=rtl]` with sidebar x > main x; switching to English set `dir=ltr` and sidebar x < main x; layout uses logical utilities (`ms-auto`, `border-e`, `start/end`, `rtl:`) | Pass |

Commands run:
- `frontend`: `yarn format` → wrote the new/changed files.
- `frontend`: `yarn typecheck` → pass.
- `frontend`: `yarn lint` → pass.
- `frontend`: `yarn format:check` → pass.
- `frontend`: `$env:VITE_API_URL='http://localhost:3000/api/v1'; yarn build` → pass (existing >500 kB chunk warning remains).
- Temporary Playwright harness against the running API + Vite dev server → 5/5 tests passed; the two temporary accounts were deleted afterwards.

### Deviations
- **Home entry added to the navigation:** the How lists Assets, Map, Users, Categories, and Dashboard, but not Home. A Home link pointing at `/` was added so the current route is visibly marked with `aria-current` before the feature routes exist; the home page's section cards exclude Home. Feature pages and their routes remain owned by their tasks (How step 6).
- **Feature links target their canonical paths:** `/assets`, `/map`, `/users`, `/categories`, and `/dashboard`. Until the owning feature tasks add those child routes, the router's `*` redirect sends them back to `/`. This keeps route ownership with the feature tasks as the How requires.
- **`/403` left outside the shell:** it keeps its current standalone page so [TASK-038](TASK-038-unauthorized-page-heading.md)'s heading change stays independent.
- **Router shape:** the shell is a protected layout route with child routes (`Outlet`) so later feature tasks can add pages under it without changing the shell.
- **Verification data:** two temporary accounts (`shell.admin@example.com`, `shell.viewer@example.com`, password `TestPass!2026`) were inserted into the local database and deleted after the run.

### Follow-ups
- Feature tasks ([TASK-017](TASK-017-users-frontend.md), [TASK-020](TASK-020-categories-frontend.md), [TASK-027](TASK-027-assets-list-page.md), [TASK-030](TASK-030-map-page-foundation.md), [TASK-035](TASK-035-dashboard-frontend.md)) must add their pages as child routes of the `AppShell` layout route; until then, their navigation links fall through to `/`.
- [TASK-037](TASK-037-signout-clears-cached-data.md) still needs to replace the auth-only cache removal in `useLogout` with a full cache clear.

