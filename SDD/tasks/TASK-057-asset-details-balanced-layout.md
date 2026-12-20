# TASK-057: Balance the asset details page columns without changing its read-only content

- **Status:** Done
- **Date:** 2026-12-20
- **Feature:** None (project-wide)
- **Kind:** Fix
- **Depends on:** [TASK-055](TASK-055-asset-details-view-page.md)
- **Blocked by:** None
- **Sources:** [PRD-049](../prds/PRD-049-standalone-asset-details-page.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [DS-045](../design-system/README.md#ds-045), [components.md](../design-system/components.md), [answer](../open-questions/ANSWERS-2026-12-20-asset-details-layout.md)
- **Touches:** frontend/src/features/assets/components/details/AssetDetailsView.tsx, frontend/src/features/assets/pages/asset-details-page.test.tsx
- **Thread:** None
- **Issue:** [#163](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/163)

## What

On desktop widths (981px and above), redistribute the existing read-only cards of `/assets/:id` into two balanced columns: the main column keeps the Basic information and Location on the map cards, and the side column holds the Status and Photo and notes cards; below 980px the page remains a single column. All fields, states, links, and roles stay unchanged.

**Out of scope:** Changing any field, label, status badge, photo/no-photo state, notes/no-notes state, read-only map behavior, "View on map" target, loading/not-found/error states, route, roles, backend API, or design tokens; changing the admin edit form `/assets/:id/edit`.

## Why

On 2026-12-20 the technical owner reported that on `/assets/:id` the side column shows only the short Status card with a large empty space below it while the main column stacks Basic information, Location on the map, and Photo and notes into a long column. Live inspection confirmed the main column is about 1114px tall and the side column about 123px at 1366x900 in both Arabic and English, leaving roughly 990px empty. The technical owner chose in writing to route this as a defect Fix task under the current [DS-045](../design-system/README.md#ds-045) (no new design decision) with the balanced two-column layout ([answer](../open-questions/ANSWERS-2026-12-20-asset-details-layout.md), Q1 option B and Q2 option A).

## How

1. In `frontend/src/features/assets/components/details/AssetDetailsView.tsx`, keep the Basic information and Location on the map cards inside the first `.asset-form__column`, and move the Photo and notes card into the second `.asset-form__column` directly after the Status card. Preserve every card's existing markup, labels, test ids, icons, read-only fields, links, and conditional no-photo/no-notes states.
2. Reuse the existing `.asset-form__layout` (`1.25fr 0.85fr` two columns at desktop, `1fr` at `max-width: 980px`) and `.asset-form__column` grid from `asset-form.css` without adding new tokens or duplicating layout rules; add a local rule only if the rendered balance needs it in `asset-details.css`.
3. Add a regression test in `frontend/src/features/assets/pages/asset-details-page.test.tsx` that renders the details page and asserts `.asset-form__layout` has two `.asset-form__column` children, the first contains the Basic information and Location on the map section headings, and the second contains the Status and Photo and notes section headings. Keep all existing field, state, link, role, and no-editing-control assertions passing.
4. Run the affected test file, the full frontend unit suite, type check, lint on changed files, format check, and production build. With the running stack, verify in Arabic (RTL) and English (LTR) at desktop 1366x900 and mobile 390x844: desktop columns are balanced (height difference at most 150px at 1366x900 with seeded `AST-000001`, no large blank side area), the page is a single column on mobile with no horizontal overflow, all details/photo/no-photo/link checks still pass, and 0 page errors. Run `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify` and `check`.

## Acceptance criteria

- **Given** `/assets/:id` at desktop width (1366x900) in Arabic (RTL) or English (LTR), **When** the page renders, **Then** the first `.asset-form__column` contains the Basic information and Location on the map cards and the second `.asset-form__column` contains the Status and Photo and notes cards, and the two column heights differ by at most 150px.
- **Given** `/assets/:id` at mobile width (390px wide, 844px tall), **When** the page renders, **Then** the cards stack in a single column with no horizontal overflow.
- **Given** the details page for a Viewer or System Admin with an asset with a photo and an asset without a photo, **When** the layout changes, **Then** all fields, status badge, read-only map pin, photo/no-photo and notes/no-notes states, back link, and "View on map" link remain present and no search/filter/pagination/cluster/edit/save/cancel/delete/upload control is added ([TASK-055](TASK-055-asset-details-view-page.md) criteria still pass).
- **Given** the updated regression test, affected tests, full frontend unit suite, type check, lint on changed files, format check, and production build, **When** they run, **Then** the affected tests and tooling pass with no new failures beyond the recorded pre-existing unrelated suite failures.

## Blockers

None

## Open questions

None

## Planning decisions

**Q1:** How should the reported `/assets/:id` layout imbalance be routed?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Record a new design-system decision for the details-page layout adjustment, then plan a Fix task | yes | |
| B | Treat the imbalance as a defect under the current [DS-045](../design-system/README.md#ds-045) and plan a Fix task without a new design-system decision | | yes |
| C | Not decided yet | | |

**Outcome:** Approved: option B chosen in writing by the technical owner on 2026-12-20 ([answer](../open-questions/ANSWERS-2026-12-20-asset-details-layout.md), Q1).

**Q2:** Which desktop layout should `/assets/:id` use while staying one column below 980px?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Balanced two columns: Main column Basic information + Location on the map; side column Status + Photo and notes; one column below 980px | yes | yes |
| B | One full-width column: all cards stacked, with status merged into Basic information | | |
| C | Full-width Basic information (status inside) above side-by-side Location on the map and Photo and notes | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner on 2026-12-20 ([answer](../open-questions/ANSWERS-2026-12-20-asset-details-layout.md), Q2).

## Spec changes

No new design-system decision and no decision change: the technical owner routed this as a defect Fix under the current [DS-045](../design-system/README.md#ds-045) ([answer](../open-questions/ANSWERS-2026-12-20-asset-details-layout.md), Q1). After the code review found that [components.md](../design-system/components.md) still described the old main/side card distribution, the technical owner chose in writing on 2026-12-20 to align that wording with Q2 option A ([answer](../open-questions/ANSWERS-2026-12-20-asset-details-layout.md), Q3): the main column keeps Basic information + Location on the map and the side column holds Status + Photo and notes, one column at ≤980px. No PRD, TDR, database, or DS decision changed.

## Implementation record

- **Started:** 2026-12-20
- **Finished:** 2026-12-20
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/features/assets/components/details/AssetDetailsView.tsx | Modified | Move the Photo and notes card from the main column into the side column after Status |
| frontend/src/features/assets/pages/asset-details-page.test.tsx | Modified | Add regression test asserting the two-column card grouping |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Desktop `/assets/:id` columns balanced with the chosen card grouping | `asset-details-page.test.tsx > groups the read-only cards into balanced main and side columns`; live Playwright at 1366x900 in `ar` and `en`: grid `640px 436px`, main column 661px (Basic information 286 + Location on the map 361), side column 575px (Status 123 + Photo and notes 439); height difference 86px (limit 150px); layout height 661px (was 1114px) and `main` scrollHeight 844px (fits viewport) | Pass |
| 2 | Mobile single column with no horizontal overflow | Live Playwright at 390x844 in `ar` and `en`: grid `302px` single column, `overflowX=false`; cards stack Basic information, Location on the map, Status, Photo and notes | Pass |
| 3 | All fields, states, links, and read-only behavior unchanged | `asset-details-page.test.tsx` (11/11 tests, both roles, no-photo/no-notes, not-found, error, RTL); live checks confirmed photo loaded, read-only Leaflet map with 1 marker, status badge, back link `/assets`, "View on map" `/map?asset=<id>`, no-photo state `لا توجد صورة`, and 0 page errors in all runs | Pass |
| 4 | Tests, type check, lint, format, build | `npm test -- src/features/assets/pages/asset-details-page.test.tsx` 11/11 passed; full `npm test` 675 passed / 3 pre-existing unrelated failures (`env.test.ts`, `ResetPasswordDialog.test.tsx`, `AccountsPage.test.tsx` reset-password case); `npm run typecheck` passed; `npm run lint` passed; Prettier check passed; `npm run build` passed; `sdd_check.py check` 0 errors/0 warnings | Pass |

Commands run: `npm test -- src/features/assets/pages/asset-details-page.test.tsx` : 11 passed; `npm test` : 80 files passed, 3 pre-existing failures (675 tests passed); `npm run typecheck` : passed; `npm run lint` : passed; `node node_modules/prettier/bin/prettier.cjs --check ...` : passed; `npm run build` : passed; live verification `node verify-057.cjs` and `check-057-map.cjs` : passed with 0 page errors.

### Deviations
- None. No CSS change was needed: the existing `.asset-form__layout` grid (`1.25fr 0.85fr`, single column at `max-width: 980px`) already produced balanced columns after moving the card.

### Follow-ups
- None.

