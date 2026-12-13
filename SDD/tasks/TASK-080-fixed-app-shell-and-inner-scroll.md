# TASK-080: The app shell keeps its header and sidebar fixed and scrolls only the main region

- **Status:** Done
- **Date:** 2026-12-13
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [PRD-005](../prds/PRD-005-responsive-web-access.md), [DS-025](../design-system/README.md#ds-025), [DS-008](../design-system/README.md#ds-008), [DS-017](../design-system/README.md#ds-017), [ARCH-004](../ARCHITECTURE.md#arch-004), [ARCH-020](../ARCHITECTURE.md#arch-020)
- **Touches:** `frontend/src/app/layouts/AppShell.tsx`, `frontend/src/app/layouts/AppShell.test.tsx`, `frontend/src/styles/globals.css`, `frontend/src/styles/theme.css`
- **Thread:** None
- **Issue:** [#86](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/86)

## What
The app shell keeps the header and sidebar fixed while only the main content region scrolls, using the [DS-025](../design-system/README.md#ds-025) thin neutral scrollbar.

**Out of scope:** the dashboard card's inner table scroll ([TASK-085](TASK-085-dashboard-category-breakdown.md)), the shared page header ([TASK-082](TASK-082-shared-page-header-and-back-control.md)), and the auth screens, which keep their own page scroll.

## Why
[PRD-005](../prds/PRD-005-responsive-web-access.md) keeps navigation reachable on every viewport, and [DS-025](../design-system/README.md#ds-025) requires the header and sidebar to stay fixed while only the main region scrolls. The current shell grows with the page (`min-h-screen`) and uses the body scrollbar, so the navigation scrolls away on long lists and the custom scrollbar never appears. [DS-008](../design-system/README.md#ds-008) keeps the density compact, and [DS-017](../design-system/README.md#ds-017) requires the scroll region to stay keyboard-operable.

## How
1. In `frontend/src/app/layouts/AppShell.tsx`, change the root wrapper from `flex min-h-screen flex-col` to `flex h-dvh flex-col overflow-hidden`.
2. Turn the header into a non-scrolling flex child: remove `sticky top-0`, keep the existing `h-[var(--layout-header-height)]`, border, padding, background, and z-index utility. Change the content row to `flex min-h-0 flex-1` and keep the desktop `aside` `shrink-0`; the sidebar must not scroll.
3. Make the `<main id="main-content">` the only scroll container: `min-w-0 flex-1 overflow-y-auto custom-scrollbar`; keep the inner `max-w-[var(--layout-content-max)]` wrapper and the padding. Change `tabIndex={-1}` to `tabIndex={0}` so the region is in the keyboard tab order and arrow keys scroll it.
4. In `frontend/src/styles/theme.css`, add the [DS-025](../design-system/README.md#ds-025) component tokens under `@theme static` next to the existing component tokens: `--scrollbar-size: 8px`, `--scrollbar-radius: var(--radius-full)`, `--scrollbar-track: var(--color-surface-subtle)`, `--scrollbar-thumb: var(--color-border-strong)`, and `--scrollbar-thumb-hover: var(--color-neutral-700)`.
5. In `frontend/src/styles/globals.css`, add an `@layer components` rule for `.custom-scrollbar`: `scrollbar-width: thin` and `scrollbar-color: var(--scrollbar-thumb) var(--scrollbar-track)` for Firefox; then `::-webkit-scrollbar` (`width`/`height: var(--scrollbar-size)`), `::-webkit-scrollbar-track` (track background and radius), `::-webkit-scrollbar-thumb` (thumb background and radius), `::-webkit-scrollbar-thumb:hover` (hover background), and `::-webkit-scrollbar-corner` (track background).
6. Add `frontend/src/app/layouts/AppShell.test.tsx`: set an authenticated System Admin in `useSessionStore`, render `AppShell` inside `I18nextProvider`, `QueryClientProvider`, and `MemoryRouter`, and assert the `main` landmark has `id="main-content"`, `tabindex="0"`, and the `custom-scrollbar` and `overflow-y-auto` classes.
7. Run the frontend type check, lint, format check, and test suite.

## Acceptance criteria
- **Given** an authenticated page with long content, **When** the user scrolls, **Then** only the main region moves and the header and sidebar stay in place.
- **Given** the app shell, **When** the page loads, **Then** the document body does not scroll and the main region is the only element with `overflow-y-auto`.
- **Given** a keyboard user, **When** they tab to the main region, **Then** it receives focus and the arrow keys scroll its content.
- **Given** a scrollable main region, **When** it renders, **Then** the scrollbar is 8px wide with the subtle track and strong thumb, and the thumb darkens to neutral-700 on hover.
- **Given** the Arabic interface, **When** the shell renders, **Then** the header, sidebar, and scrollbar keep the same layout through logical properties.
- **Given** the auth routes, **When** they render outside the shell, **Then** they still scroll normally.
- **Given** the change is complete, **When** type check, lint, format check, and tests run, **Then** they all pass.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered. The scrollbar thickness, colors, and hover behavior are the Approved [DS-025](../design-system/README.md#ds-025) values.

## Spec changes
None.

## Implementation record

- **Started:** 2026-12-13
- **Finished:** 2026-12-13
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/app/layouts/AppShell.tsx | Modified | Root `h-dvh`/`overflow-hidden`, non-sticky header, `min-h-0` content row, scrollable `main` with `custom-scrollbar` and `tabIndex={0}` (How steps 1-3) |
| frontend/src/app/layouts/AppShell.test.tsx | Created | Landmark, tabindex, and scroll-class assertions, plus a non-sticky header check (How step 6) |
| frontend/src/styles/theme.css | Modified | [DS-025](../design-system/README.md#ds-025) `--scrollbar-*` component tokens (How step 4) |
| frontend/src/styles/globals.css | Modified | `.custom-scrollbar` WebKit/Firefox rules and `body` height aligned to the dynamic viewport (How step 5) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given an authenticated page with long content, When the user scrolls, Then only the main region moves and the header and sidebar stay in place. | Manual: Playwright against the running app at 1440×500, Arabic (RTL), `/dashboard`; `main.scrollTop` 0 → 200, `body.scrollTop` 0, header top 0 throughout. | Pass |
| 2 | Given the app shell, When the page loads, Then the document body does not scroll and the main region is the only element with `overflow-y-auto`. | Manual: body/document `scrollHeight` 500 = `clientHeight` 500 = viewport; `main` computed `overflow-y: auto`, `scrollHeight` 1615 > `clientHeight` 444. Only `main` carries the `overflow-y-auto` utility; the two `overflow-x-auto` table wrappers compute `overflow-y: auto` through CSS overflow coupling but are not height-constrained and do not scroll vertically. | Pass |
| 3 | Given a keyboard user, When they tab to the main region, Then it receives focus and the arrow keys scroll its content. | Manual: `main` focused (`document.activeElement` = MAIN, `tabIndex` 0); `ArrowDown` moved `scrollTop` 0 → 40. | Pass |
| 4 | Given a scrollable main region, When it renders, Then the scrollbar is 8px wide with the subtle track and strong thumb, and the thumb darkens to neutral-700 on hover. | Manual: computed `::-webkit-scrollbar` width 8px; track `#F7F9FB` (`color.surface.subtle`), thumb `#6E7A8A` (`color.border.strong`); `--scrollbar-thumb-hover` = `#55606E` (`color.neutral.700`); Firefox `scrollbar-width: thin` + `scrollbar-color` rule present. Hover state verified by CSS/token, not triggered by automation. | Pass |
| 5 | Given the Arabic interface, When the shell renders, Then the header, sidebar, and scrollbar keep the same layout through logical properties. | Manual: RTL page (`dir="rtl"`), sidebar on the right (left 1184), main at 0, `border-e` separator; scroll behavior identical (checks 1-4 ran in RTL). | Pass |
| 6 | Given the auth routes, When they render outside the shell, Then they still scroll normally. | Manual: `/login` at 390×360; document `scrollHeight` 430 > `clientHeight` 360, html/body `overflow-y: visible`, `document.scrollingElement.scrollTop` 0 → 70. | Pass |
| 7 | Given the change is complete, When type check, lint, format check, and tests run, Then they all pass. | Commands below. | Pass |

Commands run: `yarn typecheck` (pass), `yarn lint` (pass), `yarn format:check` (pass), `yarn test` (20 files, 118 tests passed), `yarn build` (pass; pre-existing chunk-size warning only).

### Deviations
- `frontend/src/styles/globals.css`: changed `body { min-height: 100vh }` to `100dvh`. With the shell root at `h-dvh`, `100vh` can exceed the visible viewport on mobile browsers with dynamic toolbars and reintroduce body scroll, which would fail criteria 1-2. Auth pages keep visible overflow and still scroll (check 6). No spec change needed; this matches [DS-025](../design-system/README.md#ds-025) and [PRD-005](../prds/PRD-005-responsive-web-access.md).
- Added a second `AppShell.test.tsx` case (header is not `sticky` and is `shrink-0`) beyond the single `main` assertion in How step 6; it adds coverage for the fixed-header criterion and changes no behavior.

### Follow-ups
- The two dashboard table wrappers using `overflow-x-auto` compute `overflow-y: auto`; they are not height-constrained today, so they do not scroll vertically. The intentional inner scroll from [DS-028](../design-system/README.md#ds-028) arrives with [TASK-085](TASK-085-dashboard-category-breakdown.md).
- Mobile dynamic-toolbar behavior was verified in headless Chromium only; a real iOS Safari device check is not automated. Not a task yet.
