# TASK-086: The shell main region contains absolutely positioned content so the document never scrolls

- **Status:** Done
- **Date:** 2026-12-13
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Fix
- **Depends on:** [TASK-080](TASK-080-fixed-app-shell-and-inner-scroll.md), [TASK-069](TASK-069-shared-list-pagination.md)
- **Blocked by:** None
- **Sources:** [DS-030](../design-system/README.md#ds-030), [DS-025](../design-system/README.md#ds-025), [PRD-005](../prds/PRD-005-responsive-web-access.md)
- **Touches:** `frontend/src/app/layouts/AppShell.tsx`, `frontend/src/app/layouts/AppShell.test.tsx`
- **Thread:** None
- **Issue:** [#92](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/92)

## What
On every app-shell route the document scroll height equals the viewport height, so only the `<main>` region scrolls, even when the page renders absolutely positioned content below the fold.

**Out of scope:** the markup of `PaginationEllipsis` and its `sr-only` label (`frontend/src/shared/ui/pagination.tsx`) stays as it is; per-page layout changes; the auth routes, which keep their own page scroll.

## Why
[DS-030](../design-system/README.md#ds-030) requires the `<main>` scroll container to be the containing block and clipping boundary for its content, and the document body must not scroll the app shell ([DS-025](../design-system/README.md#ds-025), [PRD-005](../prds/PRD-005-responsive-web-access.md)). [TASK-080](TASK-080-fixed-app-shell-and-inner-scroll.md) made `<main>` the only scroll container but left it unpositioned, so the `sr-only` span inside [TASK-069](TASK-069-shared-list-pagination.md)'s `PaginationEllipsis` is positioned against the viewport instead of `<main>`, escapes its overflow clipping, and grows `document.scrollingElement.scrollHeight` by about 122px on pages with more than seven pages of rows (300 seeded assets = 30 pages). The page then scrolls, the header and sidebar move, and empty space appears below the shell.

## How
1. In `frontend/src/app/layouts/AppShell.tsx`, add the `relative` utility to the `<main id="main-content">` className, keeping `custom-scrollbar min-w-0 flex-1 overflow-y-auto` and the padding. `position: relative` makes `<main>` the containing block for its absolutely positioned descendants, and its `overflow-y-auto` clips them; no other positioning or stacking behavior changes (`position: fixed` overlays are portaled to `body`).
2. In `frontend/src/app/layouts/AppShell.test.tsx`, extend the existing `main` assertion with `relative`.
3. Verify in Chromium against the running app with the seeded dataset (Arabic, viewport 1536×708): open `/assets`, assert `document.scrollingElement.scrollHeight === document.scrollingElement.clientHeight`, set `main.scrollTop = main.scrollHeight`, assert the document `scrollTop` stays 0, the header top stays 0, and the pagination row sits above the main region's bottom with no gap.
4. Run `yarn typecheck`, `yarn lint`, `yarn format:check`, `yarn test`, and `yarn build` in `frontend/`.

## Acceptance criteria
- **Given** the assets list at 1536×708 with 30 pages (pagination ellipsis rendered), **When** the page loads, **Then** `document.scrollingElement.scrollHeight` equals its `clientHeight`, only `<main>` scrolls, the header stays at the top, and no empty region appears below the shell.
- **Given** the same page, **When** the user scrolls `<main>` to the bottom, **Then** the document `scrollTop` stays 0 and the header and sidebar do not move.
- **Given** any shell route with an absolutely positioned descendant inside `<main>`, **When** it renders, **Then** `<main>` is the descendant's containing block (`position: relative`) and the descendant cannot extend the document scroll area.
- **Given** the [TASK-080](TASK-080-fixed-app-shell-and-inner-scroll.md) criteria, **When** they are re-checked, **Then** they still pass: the header and sidebar are fixed, `<main>` is the only scroll container with `custom-scrollbar`, and the auth routes still scroll normally.
- **Given** the Arabic RTL interface, **When** the shell renders, **Then** the same containment holds through logical layout.
- **Given** the change is complete, **When** type check, lint, format check, tests, and build run, **Then** they all pass.

## Blockers
- None.

## Open questions
- None.

## Planning decisions

**Q1:** What rule should [DS-030](../design-system/README.md#ds-030) record to complete [DS-025](../design-system/README.md#ds-025)?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | `<main>` is the containing block and clipping boundary for absolutely positioned descendants, and the document scroll height equals the viewport on shell routes | ✅ | ✅ |
| B | Fix only the shell root (`fixed inset-0`) | | |
| C | Lock `html`/`body` scroll while the shell is mounted | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen and recorded as [DS-030](../design-system/README.md#ds-030).

## Spec changes
[DS-030](../design-system/README.md#ds-030) added to the design system (option A), extending [DS-025](../design-system/README.md#ds-025): the `<main>` scroll container must contain absolutely positioned descendants so the document scroll height equals the viewport on shell routes.

## Implementation record

- **Started:** 2026-12-13
- **Finished:** 2026-12-13
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/app/layouts/AppShell.tsx | Modified | Added the `relative` utility to `<main>` so it is the containing block and clipping boundary for absolutely positioned content (How step 1) |
| frontend/src/app/layouts/AppShell.test.tsx | Modified | Extended the main-region assertion with `relative` and named the containing-block guarantee (How step 2) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the assets list at 1536×708 with 30 pages (pagination ellipsis rendered), When the page loads, Then `document.scrollingElement.scrollHeight` equals its `clientHeight`, only `<main>` scrolls, the header stays at the top, and no empty region appears below the shell. | Manual: Playwright (Chromium) against the running app with the seeded 300-asset dataset at 1536×708, English. `htmlScrollHeight` 708 = `htmlClientHeight` 708 = `innerHeight`; `main` 816/652; header top 0; two `span.sr-only` nodes present (table caption and pagination ellipsis). | Pass |
| 2 | Given the same page, When the user scrolls `<main>` to the bottom, Then the document `scrollTop` stays 0 and the header and sidebar do not move. | Manual: `main.scrollTop` 0 → 164; document `scrollTop` 0 before and after; header top 0; sidebar stays in the flex row. | Pass |
| 3 | Given any shell route with an absolutely positioned descendant inside `<main>`, When it renders, Then `<main>` is the descendant's containing block (`position: relative`) and the descendant cannot extend the document scroll area. | Manual: computed `main` `position: relative`; with the pagination ellipsis present the document stays 708 = 708 (before the fix the same dataset measured 830 > 708). | Pass |
| 4 | Given the [TASK-080](TASK-080-fixed-app-shell-and-inner-scroll.md) criteria, When they are re-checked, Then they still pass: the header and sidebar are fixed, `<main>` is the only scroll container with `custom-scrollbar`, and the auth routes still scroll normally. | Manual: header top 0 while `main` scrolls; `main` keeps `overflow-y-auto` + `custom-scrollbar`; `/login` at 360-tall viewport has document `scrollHeight` 430 > `clientHeight` 360, so auth pages still scroll. | Pass |
| 5 | Given the Arabic RTL interface, When the shell renders, Then the same containment holds through logical layout. | Manual: `dir="rtl"`; `/assets`, `/users`, `/categories`, `/dashboard` at 1536×708 all 708 = 708 with `main` `position: relative` and header top 0; `/assets` at 1280×560 is 560 = 560. | Pass |
| 6 | Given the change is complete, When type check, lint, format check, tests, and build run, Then they all pass. | Commands below. | Pass |

Commands run: `yarn typecheck` (pass), `yarn lint` (pass), `yarn format:check` (pass), `yarn test` (21 files, 134 tests passed), `yarn build` (pass; pre-existing chunk-size warning only).

### Deviations
- None. The fix is the single `relative` utility; the pagination markup, the auth routes, and the per-page layouts are unchanged.

### Follow-ups
- The previous design-pass tasks ([TASK-080](TASK-080-fixed-app-shell-and-inner-scroll.md)–[TASK-085](TASK-085-dashboard-category-breakdown.md)) were verified against pages without pagination, which is why this leak reached a Done task. Future shell work should re-check a paginated list at a viewport shorter than the content; not a task yet.
- The mobile dynamic-toolbar behavior remains covered by headless Chromium only; no real iOS Safari check.

