# TASK-097: Restore the shell main scroll range and bottom padding on non-assistant pages

- **Status:** Done
- **Date:** 2026-12-26
- **Feature:** None (project-wide)
- **Kind:** Fix
- **Depends on:** [TASK-027](TASK-027-dashboard-home-frontend.md), [TASK-030](TASK-030-app-shell-visual-parity.md), [TASK-085](TASK-085-assistant-long-conversation-list-scroll-fix.md)
- **Blocked by:** None
- **Sources:** [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-037](../prds/PRD-037-role-based-landing-and-dashboard-home.md), [DS-025](../design-system/README.md#ds-025), [DS-030](../design-system/README.md#ds-030), [DS-040](../design-system/README.md#ds-040), [spacing-and-layout.md](../design-system/spacing-and-layout.md), [answer](../open-questions/ANSWERS-2026-12-26-dashboard-scroll-fix.md)
- **Touches:** frontend/src/app/layouts/AppShell.tsx, frontend/src/app/layouts/AppShell.test.tsx, e2e/shell-scroll.spec.ts
- **Thread:** None
- **Issue:** [#204](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/204)

## What

Restore `<main>`'s full vertical scroll range, including its bottom padding, on non-assistant shell pages so dashboard and other long pages are reachable with a visible main scrollbar, while keeping the assistant page's flex-height containment and internal conversation-list scroll from [TASK-085](TASK-085-assistant-long-conversation-list-scroll-fix.md).

**Out of scope:** Changing shell padding, max-width, scrollbar tokens or styling, or other [DS-040](../design-system/README.md#ds-040) values; changing dashboard cards or page layouts; changing assistant conversation list, thread, composer, or workspace internals; changing the public API, backend, database, or specs.

## Why

The owner reported on 2026-12-26 with a screenshot that the dashboard had no visible page scrollbar and part of the page was hidden/cut off. [DS-025](../design-system/README.md#ds-025), [DS-030](../design-system/README.md#ds-030), and the shell layout table in [spacing-and-layout.md](../design-system/spacing-and-layout.md) require `<main>` to be the only scroll container with its thin neutral scrollbar and its `20px 24px 40px` desktop / `14px 12px 32px` mobile padding. [TASK-085](TASK-085-assistant-long-conversation-list-scroll-fix.md) added `min-h-0` to `.main-inner` for the assistant long-list fix, which caps the inner wrapper at `<main>`'s content-box height on every page; the overflowing children then exclude the main bottom padding from `scrollHeight`, leaving only a 1px scroll range at the reported 1536x696 scaled viewport (and a flush bottom card instead of 40px bottom padding at shorter viewports). The owner chose option A in writing on 2026-12-26 ([answer](../open-questions/ANSWERS-2026-12-26-dashboard-scroll-fix.md)).

## How

1. Add the regression assertions first and confirm they fail against the current code:
   - In `frontend/src/app/layouts/AppShell.test.tsx`, update the main-scroll test so the shell inner wrapper is asserted to use content-sized minimum height (`min-h-fit`) for non-assistant pages and the scoped assistant override (`has-[[data-slot=assistant-page]]:min-h-0`), while `<main>` stays the only `.custom-scrollbar` / `overflow-y-auto` scroll container and retains its padding classes. Add a focused assertion that the assistant-scoped override class is present so assistant pages keep [TASK-085](TASK-085-assistant-long-conversation-list-scroll-fix.md)'s `min-h-0` behavior.
   - Add `e2e/shell-scroll.spec.ts` with live browser layout regressions: at the reported 1536x696 viewport (and 1536x600), sign in as admin, open `/`, assert `<main>` has `overflow-y: auto`, the thin scrollbar style (`custom-scrollbar` and computed `scrollbar-width: thin`), no document/body horizontal overflow, `scrollHeight - clientHeight >= 40` (the scroll range includes the 40px bottom padding), and after scrolling `<main>` to its maximum (with scroll behavior set to auto for measurement) the bottom dashboard card ends about 40px above `<main>`'s bottom instead of being flush/cut; also assert `/assets` at 1366x640 reaches its content bottom with the bottom padding available through `<main>`.
   - In the same e2e spec, sign in and open `/assistant` at 1920x935, inject extra tall conversation-list items into the existing list scroller (or set a tall child inside it) to force a long list, and assert the list scroller scrolls internally (`scrollHeight > clientHeight` and `scrollTop` changes) while `<main>` has no vertical scroll (`scrollHeight <= clientHeight + 1`) and no horizontal overflow; at 1920x600 assert the workspace stays at least 480px tall and `<main>` scrolls to bring the workspace bottom into view while the list still scrolls internally.
2. In `frontend/src/app/layouts/AppShell.tsx`, change the main inner wrapper classes from `min-h-0` to `min-h-fit has-[[data-slot=assistant-page]]:min-h-0` (keep all other shell classes, `<main>` attributes, and `.custom-scrollbar` unchanged). Confirm Tailwind compiles both utilities and that the scoped override applies when `[data-slot="assistant-page"]` is present.
3. Run the targeted tests, full frontend quality checks, the new e2e spec against the running dev servers with seeded data, and confirm the reported dashboard viewport plus assistant viewports behave as specified. Run `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify` and `check`.
4. Record the Implementation record with files, verification results, commands, and any deviations; close the task and sync the tracker.

## Acceptance criteria

- **Given** the authenticated dashboard at the reported scaled viewport 1536x696 (and at 1536x600), **When** `/` loads, **Then** `<main>` is the only page scroll container with the `.custom-scrollbar` thin neutral scrollbar style, its scroll range includes the content and the 40px bottom padding, scrolling to the maximum leaves the bottom dashboard card about 40px above `<main>`'s bottom (not cut off or flush), and there is no horizontal overflow.
- **Given** another long non-assistant page such as `/assets` at 1366x640, **When** it is scrolled to the maximum, **Then** its content bottom plus main bottom padding is reachable through `<main>`.
- **Given** the assistant page at 1920x935 with a long conversation list, **When** `/assistant` loads, **Then** the list pane scrolls internally and `<main>` does not gain a vertical scroll range from the list content; **Given** the short 1920x600 viewport, **Then** the workspace stays at least 480px tall, the list still scrolls internally, and `<main>` scrolls only the remaining overflow with no horizontal overflow.
- **Given** the updated unit and e2e tests, **When** the targeted frontend tests, `yarn typecheck`, ESLint, Prettier check, `yarn build`, the new Playwright spec, and `sdd_check.py linkify`/`check` run, **Then** they pass; any pre-existing unrelated failure is recorded with evidence.

## Blockers

None

## Open questions

None

## Planning decisions

**Q1:** How should the confirmed dashboard/shell scroll defect (no visible page scrollbar and hidden bottom content) be handled?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Create a new Fix task to restore the shell main scroll range and bottom padding for non-assistant pages while preserving assistant containment, with regression tests and viewport checks | ✅ | ✅ |
| B | Record the defect only without changing code now | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner on 2026-12-26 ([answer](../open-questions/ANSWERS-2026-12-26-dashboard-scroll-fix.md)). The task is numbered TASK-097 because [TASK-096](TASK-096-assistant-duplicate-turn-and-loading-flicker.md) belongs to the separate assistant duplicate-turn and loading-flicker Fix task.

## Spec changes

None. The defect violates existing approved decisions ([DS-025](../design-system/README.md#ds-025), [DS-030](../design-system/README.md#ds-030), [DS-040](../design-system/README.md#ds-040)); no spec was edited. The routing answer is recorded in [ANSWERS-2026-12-26-dashboard-scroll-fix.md](../open-questions/ANSWERS-2026-12-26-dashboard-scroll-fix.md).

## Implementation record

- **Started:** 2026-12-26
- **Finished:** 2026-12-27
- **Result:** Done

### Files

| Path | Change | Purpose |
|---|---|---|
| frontend/src/app/layouts/AppShell.tsx | Modified | Size the inner wrapper to content except on the assistant page. |
| frontend/src/app/layouts/AppShell.test.tsx | Modified | Cover the scoped minimum height and main scroll container. |
| e2e/shell-scroll.spec.ts | Created | Verify wheel scrolling, padding, assets and assistant list containment. |

### Verification

- Passed 12 AppShell Vitest tests, frontend typecheck, ESLint on both shell files, Prettier on all three files after formatting the new test, and frontend build (chunk size warning).
- Direct Playwright invocation lacked the test environment. Ran yarn test:e2e e2e/shell-scroll.spec.ts with the repository environment loader. Chromium passed 3/3 in 17.4 seconds. Arabic RTL wheel input moved main at 1536x696. Arabic and English both had 41px range and 40.3px clearance. At 1536x600 the range was 137px with the same clearance. Thin scrollbar styling, horizontal bounds and assets at 1366x640 passed.
- Assistant list scrolled 300px at both heights. At 1920x935 main had zero range. At 1920x600 the workspace retained 480px and main scrolled 28px.
- Human time, AI time, tokens and cost unavailable.

### Deviations

Added a wheel test in the reported Arabic locale.

### Follow-ups

None.
