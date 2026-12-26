# TASK-085: Fix the AI assistant chats page long conversation list scroll containment

- **Status:** Done
- **Date:** 2026-12-25
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Fix
- **Depends on:** [TASK-083](TASK-083-assistant-layout-spacing-and-workspace-fit.md), [TASK-080](TASK-080-assistant-chats-page-and-route.md)
- **Blocked by:** None
- **Sources:** [PRD-053](../prds/PRD-053-ai-assistant-per-user-chats-page.md), [DS-047](../design-system/README.md#ds-047), [DS-055](../design-system/README.md#ds-055), [answer](../open-questions/ANSWERS-2026-12-25-assistant-scroll-fix.md)
- **Touches:** frontend/src/app/layouts/AppShell.tsx, frontend/src/app/layouts/AppShell.test.tsx, frontend/src/features/assistant/pages/AssistantChatsPage.tsx, frontend/src/features/assistant/pages/AssistantChatsPage.test.tsx
- **Thread:** None
- **Issue:** [#193](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/193)

## What

Make a long conversation list scroll inside its own list pane on the AI assistant chats page, with the workspace filling the remaining main height and `<main>` scrolling only when the remaining height is below the 480px workspace minimum.

**Out of scope:** Changing conversation list item styles or behavior, thread/composer internals, the two-pane/Sheet breakpoints, design tokens, typography, palette, or shell layout outside constraining the existing flex-height chain; changing the public API, backend, or database; any change to [TASK-083](TASK-083-assistant-layout-spacing-and-workspace-fit.md)'s approved spacing values or [DS-055](../design-system/README.md#ds-055)'s 480px minimum.

## Why

The owner reported on 2026-12-25 that after the number of conversations grew, the chats page showed a page scroll instead of scrolling the conversation list pane. [DS-047](../design-system/README.md#ds-047) and [DS-055](../design-system/README.md#ds-055) require the conversation list and thread to scroll independently inside the workspace, which fills the remaining vertical space of `<main>` below the page header with a 480px minimum; `<main>` scrolls only when less than 480px remains. [TASK-083](TASK-083-assistant-layout-spacing-and-workspace-fit.md) introduced flex sizing for the workspace but left the shell inner content wrapper and assistant page wrapper without a `min-h-0` containment, so a long list's intrinsic height grew the flex chain (measured live at 1920x935 with 11 conversations: `<main>` `scrollHeight` 980 vs `clientHeight` 879, workspace 848px, list scroll container `scrollHeight` 800 vs `clientHeight` 800 with no internal scroll). The owner chose option A in writing on 2026-12-25 ([answer](../open-questions/ANSWERS-2026-12-25-assistant-scroll-fix.md)).

## How

1. In `frontend/src/app/layouts/AppShell.tsx`, add `min-h-0` to the main inner content wrapper (`mx-auto flex w-full min-w-0 max-w-[var(--shell-main-inner-max)] flex-1 flex-col gap-6`) so it can shrink to `<main>`'s available content height instead of growing to the intrinsic height of long child content, while `<main>` remains the scroll container for overflow when content requires more than the available height. Do not change any other shell classes.
2. In `frontend/src/features/assistant/pages/AssistantChatsPage.tsx`, add `min-h-0` to the `data-slot="assistant-page"` wrapper (`flex min-h-0 flex-1 flex-col`), keeping the `PageHeader` and workspace as its only children, the workspace classes `flex min-h-[var(--assistant-workspace-min-height)] min-w-0 flex-1 overflow-hidden ...`, and the conversation list/thread internal `overflow-y-auto` scroll containers unchanged.
3. Add the regression assertions first and confirm they fail before the fix: in `frontend/src/app/layouts/AppShell.test.tsx` assert the main inner wrapper carries `min-h-0` while `<main>` remains the only scroll container; in `frontend/src/features/assistant/pages/AssistantChatsPage.test.tsx` assert the `assistant-page` wrapper carries `min-h-0` while the workspace stays `overflow-hidden` with the list pane using `overflow-y-auto`.
4. Verify with the running app (frontend dev server and seeded backend) using Playwright with the existing many-conversation data: at 1920x935 and 900x700, `<main>` has `scrollHeight === clientHeight`, the workspace bottom meets the main content bottom (minus main bottom padding), the list scroll container has `scrollHeight > clientHeight` and scrolls internally when scrolled, and the composer remains fully visible; at 1920x600 the workspace stays at least 480px tall and `<main>` scrolls to reach the composer; at 375x667 there is no horizontal overflow and the layout remains usable. Also confirm a non-assistant route still scrolls through `<main>` normally.
5. Run changed frontend unit tests, `typecheck`, ESLint on the changed TS/TSX files, Prettier check on the changed files, and the frontend build; run `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify` and `check`.

## Acceptance criteria

- **Given** the shell renders the AI assistant page with a long conversation list (for example 11 conversations) at 1920x935, **When** `/assistant` is opened, **Then** `<main>` has no vertical page scroll (`scrollHeight === clientHeight`), the workspace fills the remaining main height and its bottom aligns with the main content bottom minus main bottom padding, and the conversation list pane scrolls internally (`scrollHeight > clientHeight`) instead of growing the page.
- **Given** the assistant page at 900x700 with a long conversation list, **When** `/assistant` is opened, **Then** `<main>` has no vertical page scroll, the list pane scrolls internally, and the composer stays fully visible inside the viewport.
- **Given** the assistant page at a short viewport (1920x600) where less than 480px remains below the header, **When** `/assistant` is opened, **Then** the workspace is at least 480px tall, `<main>` scrolls vertically so the composer and hint are reachable, the list pane still scrolls internally when its content exceeds its height, and there is no horizontal overflow.
- **Given** the assistant page at 375x667 in Arabic and English, **When** `/assistant` is opened, **Then** there is no horizontal page overflow, the compact Sheet/list behaves as before, and the header, workspace, and composer remain reachable.
- **Given** the app shell renders a long non-assistant page, **When** the shell tests and the live route are checked, **Then** `<main>` remains the only page scroll container and other pages keep their existing scrolling behavior after adding `min-h-0` to the inner content wrapper.
- **Given** the changed frontend tests, type check, ESLint, Prettier, production build, and `sdd_check.py linkify`/`check`, **When** they run, **Then** all pass; any pre-existing unrelated failure is recorded with evidence.

## Blockers

None

## Open questions

None

## Planning decisions

**Q1:** How should the confirmed long-conversation-list scroll defect on the AI assistant chats page be handled?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Create one Fix task ([TASK-085](TASK-085-assistant-long-conversation-list-scroll-fix.md)) to restore internal conversation-list scrolling by constraining the flex-height chain and add regression coverage for a long list | ✅ | ✅ |
| B | Record the defect only without changing code now | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner on 2026-12-25 ([answer](../open-questions/ANSWERS-2026-12-25-assistant-scroll-fix.md)).

## Spec changes

None. The defect violates existing approved decisions ([DS-047](../design-system/README.md#ds-047), [DS-055](../design-system/README.md#ds-055)); no spec was edited. The routing answer is recorded in [ANSWERS-2026-12-25-assistant-scroll-fix.md](../open-questions/ANSWERS-2026-12-25-assistant-scroll-fix.md).

## Implementation record

- **Started:** 2026-12-25
- **Finished:** 2026-12-25
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/app/layouts/AppShell.tsx | Modified | Added `min-h-0` to the main inner content wrapper (`.main-inner`) so long child content cannot grow the wrapper past `<main>`'s available height; `<main>` remains the only shell scroll container (How step 1) |
| frontend/src/features/assistant/pages/AssistantChatsPage.tsx | Modified | Added `min-h-0` to the `data-slot="assistant-page"` wrapper (`flex min-h-0 flex-1 flex-col`); header, workspace, and list/thread scroll containers unchanged (How step 2) |
| frontend/src/app/layouts/AppShell.test.tsx | Modified | Asserted the main inner wrapper keeps `min-h-0` alongside `flex`, `flex-1`, `min-w-0`, `flex-col` while `<main>` remains the scroll container (How step 3) |
| frontend/src/features/assistant/pages/AssistantChatsPage.test.tsx | Modified | Asserted the `assistant-page` wrapper carries `min-h-0`, the desktop list pane keeps `flex`, `h-full`, `min-h-0`, and its scroll container keeps `min-h-0 flex-1 overflow-y-auto` with the workspace `overflow-hidden` (How step 3) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | 1920x935 with 11 conversations: no `<main>` page scroll, workspace fills remaining main height, list pane scrolls internally | Live Playwright measurement (`ar`, seeded admin, 11 conversations): `<main>` `scrollHeight` 879 = `clientHeight` 879; inner and page wrappers 819px; workspace 747px bottom 895 = inner bottom (main content bottom); list scroller `scrollHeight` 800 vs `clientHeight` 699 and scrolled to `scrollTop` 101; composer top 800 bottom 894 fully visible; no horizontal overflow (main/document widths = client widths) | Pass |
| 2 | 900x700 with a long list: no `<main>` page scroll, list scrolls internally, composer fully visible | Live Playwright (`en`): `<main>` 644 = 644, composer bottom 659 inside viewport 700. At 900px the approved compact breakpoint (`max-compact` ≤980px) hides the desktop `aside` and uses the Sheet; opening Chats showed the list scroller `scrollHeight` 800 vs `clientHeight` 586 with 11 items and `scrollTop` moved to 100 when scrolled. Also checked 1024x700 (desktop two-pane): list scroller 800 vs 464, scrolled to 100, `<main>` 644 = 644 | Pass |
| 3 | 1920x600 short viewport: workspace stays ≥480px, `<main>` scrolls to reach the composer, list still scrolls internally, no horizontal overflow | Live Playwright (`ar`): workspace height 480px, `<main>` `scrollHeight` 572 vs `clientHeight` 544 (28px scroll range); setting `scrollTop` to max moved it to 28 and brought composer bottom to 599 inside the 600px viewport; list scroller 800 vs 432 and scrolled internally; widths equal (no horizontal overflow) | Pass |
| 4 | 375x667 in Arabic and English: no horizontal overflow, compact Sheet/list unchanged, header/workspace/composer reachable | Live Playwright both locales: document/main widths equal client widths (no horizontal overflow); compact layout hides desktop `aside`, workspace 480px tall, `<main>` `scrollHeight` 639 vs `clientHeight` 611 so the page scrolls to reach the composer (workspace bottom 695, composer bottom 694); header and Chats trigger present | Pass |
| 5 | Non-assistant long page still scrolls through `<main>` only | AppShell unit test with 3000px content passes; live `/assets` at 1366x640 (`ar`): `<main>` `scrollHeight` 987 vs `clientHeight` 584 with `overflow-y: auto`, inner wrapper carries `min-h-0` | Pass |
| 6 | Changed frontend tests, type check, ESLint, Prettier, build, and `linkify`/`check` pass; pre-existing unrelated failures recorded | Unit tests: 2 suites / 26 tests passed; `yarn typecheck` passed; ESLint passed on 4 changed files; Prettier check passed; `yarn build` passed (existing >500kB chunk-size warning only); `sdd_check.py linkify` and `check` run at close | Pass |

Commands run (from `frontend/` unless noted):
- `yarn vitest run src/app/layouts/AppShell.test.tsx src/features/assistant/pages/AssistantChatsPage.test.tsx` : before the fix, 3 tests failed on the missing `min-h-0` assertions; after the fix, 2 suites / 26 tests passed.
- `yarn typecheck` : passed.
- `yarn eslint src/app/layouts/AppShell.tsx src/app/layouts/AppShell.test.tsx src/features/assistant/pages/AssistantChatsPage.tsx src/features/assistant/pages/AssistantChatsPage.test.tsx` : passed.
- `yarn prettier --check <same 4 files>` : passed.
- `yarn build` : passed (Vite chunk-size warning pre-existing).
- Live verification via temporary Playwright scripts outside the repo (`verify-task085-scroll.mjs`, `verify-task085-extra.mjs`) against the running dev frontend (port 5173) and seeded backend, using the existing admin data with 11 conversations; results in criteria 1-5.
- `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify` and `check` : run after closing the task (0 errors, known warnings only).

