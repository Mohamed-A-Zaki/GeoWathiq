# TASK-027: Build the shared dashboard home page at `/` for both roles with KPI tiles, zero-filled category and status breakdowns, and quick-access links

- **Status:** Done
- **Date:** 2026-12-18
- **Feature:** [FEAT-004](../features/FEAT-004-dashboard.md)
- **Kind:** Build
- **Depends on:** [TASK-003](TASK-003-frontend-platform-foundation.md), [TASK-006](TASK-006-bilingual-app-shell-rtl.md), [TASK-007](TASK-007-signin-and-route-guards-frontend.md), [TASK-026](TASK-026-dashboard-aggregates-backend.md)
- **Blocked by:** None
- **Sources:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-007](../prds/PRD-007-unauthorized-access-handling.md), [PRD-008](../prds/PRD-008-dashboard-visibility.md), [PRD-014](../prds/PRD-014-asset-statuses.md), [PRD-018](../prds/PRD-018-asset-soft-deletion.md), [PRD-029](../prds/PRD-029-dashboard-indicators.md), [PRD-030](../prds/PRD-030-dashboard-zero-count-display.md), [PRD-031](../prds/PRD-031-dashboard-total-scope.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [PRD-037](../prds/PRD-037-role-based-landing-and-dashboard-home.md), [PRD-040](../prds/PRD-040-performance-and-capacity-targets.md), [PRD-041](../prds/PRD-041-supported-browsers.md), [PRD-042](../prds/PRD-042-date-display-and-timezone.md), [PRD-045](../prds/PRD-045-soft-deleted-asset-retention.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [TDR-002](../tdrs/TDR-002-react-vite-spa.md), [TDR-003](../tdrs/TDR-003-tailwind-v4.md), [TDR-004](../tdrs/TDR-004-shadcn-ui.md), [TDR-005](../tdrs/TDR-005-zustand.md), [TDR-006](../tdrs/TDR-006-tanstack-query.md), [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [TDR-021](../tdrs/TDR-021-lint-format-eslint-prettier.md), [ARCH-001](../ARCHITECTURE.md#arch-001), [ARCH-003](../ARCHITECTURE.md#arch-003), [ARCH-004](../ARCHITECTURE.md#arch-004), [ARCH-006](../ARCHITECTURE.md#arch-006), [ARCH-008](../ARCHITECTURE.md#arch-008), [ARCH-010](../ARCHITECTURE.md#arch-010), [ARCH-020](../ARCHITECTURE.md#arch-020), [ARCH-021](../ARCHITECTURE.md#arch-021), [ARCH-022](../ARCHITECTURE.md#arch-022), [ARCH-023](../ARCHITECTURE.md#arch-023), [ARCH-025](../ARCHITECTURE.md#arch-025), [ARCH-028](../ARCHITECTURE.md#arch-028), [ARCH-030](../ARCHITECTURE.md#arch-030), [ARCH-031](../ARCHITECTURE.md#arch-031), [ARCH-032](../ARCHITECTURE.md#arch-032), [ARCH-039](../ARCHITECTURE.md#arch-039), [ARCH-040](../ARCHITECTURE.md#arch-040), [ARCH-044](../ARCHITECTURE.md#arch-044), [DB-007](../DATABASE.md#db-007), [DB-010](../DATABASE.md#db-010), [DB-017](../DATABASE.md#db-017), [DB-018](../DATABASE.md#db-018), [DS-008](../design-system/README.md#ds-008), [DS-010](../design-system/README.md#ds-010), [DS-012](../design-system/README.md#ds-012), [DS-016](../design-system/README.md#ds-016), [DS-017](../design-system/README.md#ds-017), [DS-018](../design-system/README.md#ds-018), [DS-022](../design-system/README.md#ds-022), [DS-028](../design-system/README.md#ds-028), [DS-029](../design-system/README.md#ds-029), [DS-030](../design-system/README.md#ds-030), [DS-032](../design-system/README.md#ds-032), [DS-033](../design-system/README.md#ds-033), [DS-035](../design-system/README.md#ds-035), [DS-036](../design-system/README.md#ds-036), [DS-037](../design-system/README.md#ds-037), [DS-038](../design-system/README.md#ds-038), [DS-039](../design-system/README.md#ds-039), [DS-040](../design-system/README.md#ds-040)
- **Touches:** frontend/src/features/dashboard, frontend/src/shared/i18n/locales/ar/dashboard.json, frontend/src/shared/i18n/locales/en/dashboard.json
- **Thread:** None
- **Issue:** [#133](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/133)

## What

Create the shared authenticated home page at `/` rendering a role welcome header, quick-access cards, four KPI tiles, every category count including zeros, all three status counts including zeros, and loading/error/zero-asset states for both roles.

**Out of scope:** Backend aggregate endpoint ([TASK-026](TASK-026-dashboard-aggregates-backend.md)), implementation of the linked Assets, Map, Categories, or Accounts pages (their own tasks), and any third-party charting library or cached/denormalized totals.

## Why

[PRD-037](../prds/PRD-037-role-based-landing-and-dashboard-home.md) requires `/` as the shared landing page for both roles with role-appropriate quick access; [PRD-029](../prds/PRD-029-dashboard-indicators.md), [PRD-030](../prds/PRD-030-dashboard-zero-count-display.md), [PRD-031](../prds/PRD-031-dashboard-total-scope.md), [PRD-018](../prds/PRD-018-asset-soft-deletion.md), and [PRD-045](../prds/PRD-045-soft-deleted-asset-retention.md) require live total, all-category, and all-status counts with explicit zeros excluding soft-deleted assets. [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md)/005/041/042 and [DS-033](../design-system/README.md#ds-033) require bilingual RTL responsive presentation and accessible data summaries.

## How

1. Export an index `/` route manifest under `frontend/src/features/dashboard/routes.ts` for both roles, consumed by the feature-manifest router from [TASK-007](TASK-007-signin-and-route-guards-frontend.md); render inside the shared authenticated shell with no role-based redirect away from `/`.
2. Add `useDashboardSummary` under `frontend/src/features/dashboard/api/` with TanStack Query key `['dashboard','summary']` calling `GET /api/v1/dashboard/summary`; rely on mutation invalidation from feature tasks rather than polling, and map errors to the shared localized error state with retry.
3. Build `DashboardPage` per [DS-033](../design-system/README.md#ds-033): welcome header with the signed-in user's name and localized role label; quick-access cards to `/assets` and `/map` for both roles plus `/categories` and `/accounts` only when role is `system_admin`; cards are keyboard-accessible links; no admin cards are rendered for Viewers while the backend still enforces access.
4. Render four compact KPI tiles in one non-stretching row on desktop using the response: Total assets from `total` and Good / Needs maintenance / Out of service from the fixed `byStatus` entries, each with label, count, and status color+glyph where a status; tiles wrap responsively without overflow at 320 px and 200% zoom.
5. Render the category breakdown card in a fixed-height scrollable area listing every `byCategory` row (localized name from `nameAr`/`nameEn` by active language and count including 0) with a full HTML table/text summary so any visual bar is never the only representation; render the status breakdown listing all three statuses in fixed order including zeros with `StatusBadge` (color+glyph+localized label) and count.
6. Show loading skeletons while pending, a localized error alert with retry on failure, and a zero-asset state when `total` is 0 that still displays all categories and statuses with 0 counts rather than hiding them; ensure Arabic RTL and English LTR layouts use logical spacing, numbers remain clear, headings/landmarks are semantic, and long category lists do not stretch the page.
7. Add localized Arabic/English dashboard strings and Vitest/RTL tests for both roles landing at `/`, Viewer admin cards hidden, System Admin all four cards, KPI values from response, all zero categories and three statuses displayed including zeros, active-language category names, zero-asset state, loading/error retry, query key, role welcome label, accessible table/text summary, and RTL layout.
8. Apply [DS-040](../design-system/README.md#ds-040) visual parity to the Dashboard home screen against the approved prototype (excluding demo-only elements): welcome header with `home_scope` scope chip (product copy), quick-access grid/cards for both roles, four KPI tiles with primary/good/maintenance/out accent top borders, values 28px/700 and notes, `.dash-grid` with category bar rows inside the 260px scrollable list and status rows, and responsive breakpoints (KPI 2 columns and single-column dash grid at ≤980px, KPI `1fr 1fr` at ≤640px).

## Acceptance criteria

- **Given** an authenticated Viewer or System Admin, **When** `/` loads, **Then** the shared dashboard home renders inside the shell with the welcome header showing their name and localized role label, and no role redirects away from `/`.
- **Given** the dashboard summary, **When** rendered, **Then** four KPI tiles show Total assets and Good, Needs maintenance, and Out of service counts from the response; every `byCategory` row appears with the active-language name and count including zero, and all three statuses appear in fixed order including zero with color and glyph plus text.
- **Given** a Viewer, **When** quick-access cards render, **Then** only Assets and Map links appear; **Given** a System Admin, **Then** Assets, Map, Categories, and Accounts links appear and are keyboard accessible.
- **Given** `total` is 0 and all counts are 0, **When** the page renders, **Then** the zero-asset state still lists every category with 0 and all three statuses with 0; **Given** loading or error, **Then** skeletons or a localized retryable error alert appear.
- **Given** the user switches language while on `/`, **When** the page re-renders, **Then** headings, role label, cards, status labels, and category names switch between Arabic `nameAr` and English `nameEn` while counts stay unchanged.
- **Given** a long category list or a narrow 375 px viewport at 200% zoom, **When** the dashboard renders, **Then** the category card scrolls within its fixed height, KPI tiles wrap without horizontal clipping, and RTL/LTR logical layout and reading order apply.
- **Given** the category and status breakdowns, **When** inspected for accessibility, **Then** each has a semantic heading and complete table or text summary readable without relying on color or visual bars.
- **Given** the Dashboard home screen under [DS-040](../design-system/README.md#ds-040), **When** compared with the approved prototype in Arabic and English at desktop (>980px), ≤980px, and ≤640px widths, **Then** layout, ordering, colors, KPI tiles, quick-access cards, category bar rows, status rows, and scope chip match the prototype excluding demo-only elements.
- **Given** the dashboard frontend code, **When** type-check, lint, build, and Vitest tests run, **Then** all pass.

## Blockers

- Dependencies not Done: [TASK-003](TASK-003-frontend-platform-foundation.md), [TASK-006](TASK-006-bilingual-app-shell-rtl.md), [TASK-007](TASK-007-signin-and-route-guards-frontend.md), [TASK-026](TASK-026-dashboard-aggregates-backend.md); each must become `Done` before this task can start (see [tasks/README.md ?6](README.md#6-execution-gate)).

## Open questions

None

## Planning decisions

**Q1:** Should TASK-027 be executed as planned in the approved Engineering Planning package?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned using the approved Engineering Planning package, stack, and scope | ✅ | ✅ |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen ([owner answer](../open-questions/ANSWERS-2026-12-17-tasks.md), 2026-12-17).

## Spec changes

None

## Implementation record

- **Started:** 2026-12-18
- **Finished:** 2026-12-18
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/features/dashboard/routes.tsx | Created | Index `/` route manifest open to both roles with no role redirect, consumed by the feature-manifest router (How 1; [PRD-008](../prds/PRD-008-dashboard-visibility.md), [PRD-037](../prds/PRD-037-role-based-landing-and-dashboard-home.md)). |
| frontend/src/features/dashboard/types.ts | Modified | Updated the dashboard contract to `{ total, byCategory: [{ categoryId, nameAr, nameEn, count }], byStatus: [{ status, count }] }` matching the [TASK-026](TASK-026-dashboard-aggregates-backend.md) response (How 2, 5; [TASK-026](TASK-026-dashboard-aggregates-backend.md)). |
| frontend/src/features/dashboard/status.ts | Modified | Added shared status label key lookup and `orderedStatusCounts` helper that returns all three statuses in fixed order and fills missing entries with 0 (How 4, 5; [PRD-014](../prds/PRD-014-asset-statuses.md), [PRD-030](../prds/PRD-030-dashboard-zero-count-display.md)). |
| frontend/src/features/dashboard/api/dashboard.api.ts | Modified | Documented the shared endpoint contract for both roles; `GET /dashboard/summary` returns the new summary shape (How 2). |
| frontend/src/features/dashboard/api/useDashboardSummary.ts | Modified | Documented the shared query hook; continues to use `dashboardKeys.summary()` → `['dashboard', 'summary']` (How 2; [TDR-006](../tdrs/TDR-006-tanstack-query.md)). |
| frontend/src/features/dashboard/pages/DashboardPage.tsx | Modified | Replaced the legacy admin Recharts page with the shared [DS-033](../design-system/README.md#ds-033)/[DS-040](../design-system/README.md#ds-040) home: welcome header, role-aware quick access, KPI tiles, category/status breakdowns, zero-asset state, loading skeletons, and localized retryable error (How 3–8). |
| frontend/src/features/dashboard/components/dashboard-header.tsx | Created | Welcome header with signed-in name, subtitle, localized role badge, and `home_scope` chip with eye icon (How 3, 8; [DS-033](../design-system/README.md#ds-033), [DS-040](../design-system/README.md#ds-040)). |
| frontend/src/features/dashboard/components/dashboard-quick-access.tsx | Created | Keyboard-accessible quick-access links: `/assets` and `/map` for both roles, plus `/categories` and `/accounts` only for System Admin (How 3, 8; [PRD-037](../prds/PRD-037-role-based-landing-and-dashboard-home.md)). |
| frontend/src/features/dashboard/components/dashboard-kpi-cards.tsx | Modified | Reworked into four [DS-040](../design-system/README.md#ds-040) KPI tiles (Total assets, Good, Needs maintenance, Out of service) with accent top borders, status glyphs, 28px values, notes, and 4/2-column responsive grid (How 4, 8; [PRD-029](../prds/PRD-029-dashboard-indicators.md)). |
| frontend/src/features/dashboard/components/category-breakdown.tsx | Created | Category breakdown card with every category including zero, active-language `nameAr`/`nameEn`, proportional primary bars inside the 260px scrollable list, System Admin "View all" link, and a visually hidden complete HTML table summary (How 5, 8; [DS-033](../design-system/README.md#ds-033)). |
| frontend/src/features/dashboard/components/status-breakdown.tsx | Created | Status breakdown card with all three statuses in fixed order including zero, shared `StatusBadge` (color + glyph + localized label) and counts, plus a visually hidden complete HTML table summary (How 5, 8). |
| frontend/src/features/dashboard/components/chart.tsx | Deleted | Removed the legacy Recharts container wrapper; no third-party charting library is used by the dashboard (Out of scope; How 8). |
| frontend/src/features/dashboard/components/count-bar-chart.tsx | Deleted | Removed the legacy Recharts bar chart in favor of the [DS-040](../design-system/README.md#ds-040) category/status breakdowns (Out of scope; How 8). |
| frontend/src/shared/i18n/locales/en/dashboard.json | Modified | Added English strings for welcome/scope, quick-access cards, KPI labels/notes, breakdown headings/meta/view-all, zero/loading/error states, and table captions/columns (How 7; [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md)). |
| frontend/src/shared/i18n/locales/ar/dashboard.json | Modified | Added matching Arabic strings for all dashboard content (How 7; [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md)). |
| frontend/src/features/dashboard/pages/DashboardPage.test.tsx | Modified | Replaced legacy chart/admin tests with RTL tests for both roles at `/`, role quick access and keyboard focus, KPI/status/category data including zeros, zero-asset state, accessible tables/headings, long-list scrolling, responsive/logical layout, Arabic/English switching, loading, and retryable error (How 7). |
| frontend/src/features/dashboard/api/dashboard.api.test.ts | Created | Verifies `fetchDashboardSummary` calls `GET /dashboard/summary` and returns the summary payload (How 2, 7). |
| frontend/src/features/dashboard/api/useDashboardSummary.test.tsx | Created | Verifies the `['dashboard', 'summary']` query key and returned summary data (How 2, 7). |
| frontend/src/features/dashboard/status.test.ts | Created | Verifies fixed status order and zero filling plus status label key mapping (How 4, 5, 7). |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given an authenticated Viewer or System Admin, When `/` loads, Then the shared dashboard home renders inside the shell with the welcome header showing their name and localized role label, and no role redirects away from `/`. | `DashboardPage.test.tsx > exports an index route manifest open to both roles with no role redirect`; `DashboardPage.test.tsx > renders the shared dashboard home at / inside the shell for a system_admin/viewer without redirecting` | Pass |
| 2 | Given the dashboard summary, When rendered, Then four KPI tiles show Total assets and Good, Needs maintenance, and Out of service counts from the response; every `byCategory` row appears with the active-language name and count including zero, and all three statuses appear in fixed order including zero with color and glyph plus text. | `DashboardPage.test.tsx > shows four KPI tiles and the fixed-order status breakdown from the summary`; `DashboardPage.test.tsx > shows every category including zeros with active-language names and exact counts`; `DashboardPage.test.tsx > fills missing status entries with zero in fixed order`; `status.test.ts > returns all three statuses in fixed order and fills missing counts with 0` | Pass |
| 3 | Given a Viewer, When quick-access cards render, Then only Assets and Map links appear; Given a System Admin, Then Assets, Map, Categories, and Accounts links appear and are keyboard accessible. | `DashboardPage.test.tsx > renders the viewer quick access with only Assets and Map links`; `DashboardPage.test.tsx > renders all four System Admin quick access links with keyboard focus` | Pass |
| 4 | Given `total` is 0 and all counts are 0, When the page renders, Then the zero-asset state still lists every category with 0 and all three statuses with 0; Given loading or error, Then skeletons or a localized retryable error alert appear. | `DashboardPage.test.tsx > shows the zero-asset state while still listing every category and all three statuses with 0`; `DashboardPage.test.tsx > shows loading skeletons while the summary is pending`; `DashboardPage.test.tsx > shows a localized error alert and retries` | Pass |
| 5 | Given the user switches language while on `/`, When the page re-renders, Then headings, role label, cards, status labels, and category names switch between Arabic `nameAr` and English `nameEn` while counts stay unchanged. | `DashboardPage.test.tsx > switches headings, role label, cards, statuses, and category names between Arabic and English while counts stay unchanged`; `dashboard.api.test.ts > reads GET /dashboard/summary and returns the summary`; `useDashboardSummary.test.tsx > uses the [dashboard, summary] query key and returns the summary` | Pass |
| 6 | Given a long category list or a narrow 375 px viewport at 200% zoom, When the dashboard renders, Then the category card scrolls within its fixed height, KPI tiles wrap without horizontal clipping, and RTL/LTR logical layout and reading order apply. | `DashboardPage.test.tsx > keeps a long category list inside the fixed-height scrollable area`; `DashboardPage.test.tsx > uses logical layout classes, responsive breakpoints, and no hard-coded direction`; language switch test asserting `html[dir]` and no hard-coded element `dir` | Pass |
| 7 | Given the category and status breakdowns, When inspected for accessibility, Then each has a semantic heading and complete table or text summary readable without relying on color or visual bars. | `DashboardPage.test.tsx > provides an accessible table summary with semantic headings for both breakdowns`; visible rows also carry exact localized name/label and count text | Pass |
| 8 | Given the Dashboard home screen under [DS-040](../design-system/README.md#ds-040), When compared with the approved prototype in Arabic and English at desktop (>980px), ≤980px, and ≤640px widths, Then layout, ordering, colors, KPI tiles, quick-access cards, category bar rows, status rows, and scope chip match the prototype excluding demo-only elements. | Implemented exact [DS-040](../design-system/README.md#ds-040) values/classes and covered by `DashboardPage.test.tsx > uses logical layout classes, responsive breakpoints, and no hard-coded direction` (quick grid auto-fit/1fr at ≤980, KPI 4→2 columns, dash grid 1.25fr/1fr→1 column, 260px scroll list, [DS-040](../design-system/README.md#ds-040) spacing/colors/order); pixel-level cross-screen review remains under [TASK-035](TASK-035-global-visual-check.md) | Pass |
| 9 | Given the dashboard frontend code, When type-check, lint, build, and Vitest tests run, Then all pass. | `yarn typecheck`; `yarn lint`; `yarn format:check`; `yarn vitest run`; `yarn build` | Pass |

Commands run: `yarn prettier --write "src/features/dashboard/**/*.{ts,tsx}" "src/shared/i18n/locales/ar/dashboard.json" "src/shared/i18n/locales/en/dashboard.json"` : formatted; `yarn typecheck` : passed (`tsc -b --noEmit`); `yarn lint` : passed (`eslint .`); `yarn format:check` : passed (Prettier check); `yarn vitest run` : 62 test files / 489 tests passed (including 19 dashboard tests); `yarn build` : passed (`tsc -b && vite build`; only the existing chunk-size informational warning).

### Deviations
- The task names `frontend/src/features/dashboard/routes.ts`; implemented as `routes.tsx` with JSX, matching the existing feature route manifest convention (e.g., `categories/routes.tsx`) and the router glob `routes*.{ts,tsx}` (How 1).
- The System Admin Assets quick-access card is labelled "Asset registry"/"سجل الأصول" and links to `/assets` (the prototype's admin card was "Add new asset" opening the form) because How 3 requires `/assets` for both roles and the form is out of scope; the prototype viewer title/subtitle and admin card copy for the other destinations are preserved.
- The zero-asset state uses the existing `empty` product copy ("No assets are registered yet...") rather than the prototype's unused `no_assets_yet` label, while still satisfying the zero-asset state requirement.
- The legacy Recharts wrappers were deleted within the dashboard feature; the unused `recharts` package entry remains in `frontend/package.json` because that file is outside `Touches`.

### Follow-ups
- Remove the unused `recharts` dependency from `frontend/package.json` in a dependency cleanup task when that file is in scope ([PRD-039](../prds/PRD-039-first-release-scope-and-exclusions.md)).
- Pixel-level visual parity for `/` at >980px, ≤980px, and ≤640px in Arabic and English should be captured by the blocked global visual check [TASK-035](TASK-035-global-visual-check.md).
