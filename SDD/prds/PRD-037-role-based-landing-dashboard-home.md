# PRD-037: Role-based landing page and the dashboard as the admin home

- **Status:** Approved
- **Date:** 2026-12-15
- **Feature:** [FEAT-004](../features/FEAT-004-dashboard.md)
- **Related:** [PRD-001](PRD-001-user-roles-and-permissions.md), [PRD-005](PRD-005-responsive-web-access.md), [PRD-007](PRD-007-unauthorized-access-handling.md), [PRD-008](PRD-008-dashboard-visibility-admin-only.md), [PRD-029](PRD-029-dashboard-indicators.md), [PRD-030](PRD-030-dashboard-zero-count-display.md), [PRD-031](PRD-031-dashboard-total-scope.md)

## Context
Today `/` opens a separate home page with a welcome line, the signed-in role, and links to the sections the role may open, while `/dashboard` is a separate System Admin-only page with the indicators. The user wants to land on the dashboard directly after sign-in and move the useful home content into the dashboard, in a cleaner and better-organized order. The dashboard stays System Admin-only per [PRD-008](PRD-008-dashboard-visibility-admin-only.md), so the Viewer needs its own landing destination and the root route must behave differently by role. The existing colors, fonts, design tokens, RTL/LTR behavior, and dashboard indicators stay unchanged.

## Options offered and your choice

**Q1. Viewer landing after sign-in**
**Question:** Since the dashboard is System Admin-only, where should a Viewer land after sign-in?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | System Admin lands on `/` as the Dashboard; Viewer lands on `/assets` | | ✅ |
| B | System Admin lands on the Dashboard; Viewer keeps a separate home page with welcome and section cards | ✅ | |
| C | Dashboard becomes visible to both roles and `/` is the Dashboard for everyone | | |
| D | Not decided yet | | |

**Q2. Dashboard element order**
**Question:** What order should the dashboard home use?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Header with welcome and role badge, then quick-access cards, then KPI tiles, then charts and tables | | ✅ |
| B | Header with welcome and role badge, then KPI tiles, then quick-access cards, then charts and tables | ✅ | |
| C | Header with welcome and role badge, then KPI tiles, then charts and tables, then quick-access cards | | |
| D | Not decided yet | | |

**Q3. Routes and navigation**
**Question:** What happens to the `/dashboard` URL and the Home item in the navigation?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | `/` shows the Dashboard for System Admin, `/dashboard` redirects to `/`, and the Home item is removed from navigation | ✅ | ✅ |
| B | `/` shows the Dashboard and `/dashboard` redirects to `/`, but both Home and Dashboard remain in navigation | | |
| C | The old home page stays separately at `/` and the Dashboard stays at `/dashboard` | | |
| D | Not decided yet | | |

**Q4. Quick-access cards inside the dashboard**
**Question:** Which cards from the old home page should appear inside the dashboard?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | The other sections only: Assets, Map, Users, and Categories (never a Dashboard card for the current page) | ✅ | ✅ |
| B | The same cards as the old home page, including a Dashboard card | | |
| C | Assets and Map only | | |
| D | Not decided yet | | |

**Outcome:** Approved: options A, A, A, and A chosen for Q1–Q4.

## Decision
1. **System Admin landing:** `/` is the Dashboard home. After sign-in (or after completing the forced password change), a System Admin lands on `/` and sees the dashboard directly.
2. **Viewer landing:** after sign-in (or after completing the forced password change), and any time a Viewer opens `/`, the Viewer is redirected to `/assets`. The Viewer navigation shows Assets and Map only.
3. **Legacy dashboard URL:** `/dashboard` redirects a System Admin to `/`. Direct access by a Viewer remains blocked with the "not authorized" page per [PRD-007](PRD-007-unauthorized-access-handling.md) and [PRD-008](PRD-008-dashboard-visibility-admin-only.md).
4. **Navigation:** the Home item is removed. System Admin navigation contains Dashboard (at `/`), Assets, Map, Users, and Categories, in that order. Viewer navigation contains Assets and Map only.
5. **Dashboard home content and order:** the dashboard renders, from top to bottom:
   - A page header with the Dashboard title, a welcome line containing the signed-in user's name, and the user's role badge.
   - A quick-access section with cards linking to Assets, Map, Users, and Categories. The dashboard itself is not a card. Each card shows the section icon, its localized name, and a directional arrow.
   - The KPI tiles (total assets and counts by status) per [PRD-029](PRD-029-dashboard-indicators.md)–[PRD-031](PRD-031-dashboard-total-scope.md).
   - The by-status and by-category charts and exact-count tables.
6. **Design continuity:** the dashboard keeps the existing design system, colors, fonts, spacing tokens, compact density, RTL/LTR behavior, and responsive layout. Quick-access cards reuse the established card-link styling from the old home page.
7. **Existing indicator behavior:** loading, error/retry, empty-registry, zero-count, top-N plus "Other", and fixed-height exact-table behavior remain unchanged.

Out of scope: changes to backend endpoints or indicator calculations, changing dashboard visibility ([PRD-008](PRD-008-dashboard-visibility-admin-only.md)), adding new roles, changing the asset, map, user, or category screens, and new design tokens.

## Consequences
- The standalone home page and its Home navigation entry are removed; its welcome, role badge, and section-card content moves into the dashboard.
- The router gains a role-aware landing route at `/`; `/dashboard` becomes an admin-guarded redirect to `/`.
- The quick cards are limited to the four admin sections and exclude the current dashboard page.
- Navigation keys and localized home labels move to the dashboard namespace; the Home nav label is removed.
- Unit tests and browser e2e tests are updated for role-based landing, the removed Home item, the `/dashboard` redirect, and the new dashboard section order.

## Acceptance criteria
- **Given** a System Admin, **When** they sign in, **Then** they land on `/` and see the Dashboard heading, a welcome line with their name, their role badge, quick-access cards, KPI tiles, and the charts.
- **Given** a Viewer, **When** they sign in, **Then** they land on `/assets` and see only Assets and Map in navigation.
- **Given** an authenticated Viewer, **When** they open `/`, **Then** they are redirected to `/assets`.
- **Given** an authenticated Viewer, **When** they open `/dashboard`, **Then** they see the "not authorized" page and stay signed in.
- **Given** a System Admin, **When** they open `/dashboard`, **Then** they are redirected to `/` and see the Dashboard.
- **Given** a System Admin, **When** the navigation renders, **Then** it shows Dashboard at `/`, Assets, Map, Users, and Categories, and no Home item.
- **Given** the dashboard, **When** it renders, **Then** the header comes first, then the four quick-access cards (Assets, Map, Users, Categories and no Dashboard card), then the KPI tiles, then the by-status and by-category charts and tables.
- **Given** a quick-access card, **When** the user activates it, **Then** it opens that section's route.
- **Given** Arabic or English, **When** the dashboard home renders, **Then** the labels, heading, and welcome line follow the active locale and direction, and the cards and layout stay responsive with the existing design tokens.
- **Given** the dashboard indicators load, **When** the summary is loading, fails, or is empty, **Then** the existing loading, error/retry, empty, and zero-count behavior still holds.
- **Given** the change is complete, **When** type check, lint, format check, unit tests, and the relevant browser e2e tests run, **Then** they all pass.
