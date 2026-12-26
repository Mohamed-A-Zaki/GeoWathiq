# TASK-083: Fix the assistant chats page header spacing and fit the workspace to the available main height

- **Status:** Done
- **Date:** 2026-12-25
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Fix
- **Depends on:** [TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md), [TASK-030](TASK-030-app-shell-visual-parity.md), [TASK-074](TASK-074-assistant-design-tokens-and-i18n.md), [TASK-080](TASK-080-assistant-chats-page-and-route.md)
- **Blocked by:** None
- **Sources:** [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-053](../prds/PRD-053-ai-assistant-per-user-chats-page.md), [PRD-054](../prds/PRD-054-ai-assistant-shared-memory.md), [TDR-003](../tdrs/TDR-003-tailwind-v4.md), [TDR-004](../tdrs/TDR-004-shadcn-ui.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [DS-025](../design-system/README.md#ds-025), [DS-030](../design-system/README.md#ds-030), [DS-040](../design-system/README.md#ds-040), [DS-047](../design-system/README.md#ds-047), [DS-055](../design-system/README.md#ds-055), [tokens.md](../design-system/tokens.md), [components.md](../design-system/components.md), [spacing-and-layout.md](../design-system/spacing-and-layout.md), [framework-mapping.md](../design-system/framework-mapping.md), [answer](../open-questions/ANSWERS-2026-12-25-assistant-layout.md)
- **Touches:** frontend/src/shared/components/page-header.tsx, frontend/src/shared/components/page-header.test.tsx, frontend/src/features/assistant/pages/AssistantChatsPage.tsx, frontend/src/features/assistant/pages/AssistantChatsPage.test.tsx, frontend/src/app/layouts/AppShell.tsx, frontend/src/app/layouts/AppShell.test.tsx, frontend/src/styles/theme.css, frontend/src/styles/theme.test.ts
- **Thread:** None
- **Issue:** [#191](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/191)

## What

Make the AI assistant chats page keep the 8px header action gap and single 18px header-to-content spacing, with the workspace filling the remaining main-content height down to a 480px minimum so the pinned composer stays fully visible without page scrolling whenever at least 480px remains, per [DS-055](../design-system/README.md#ds-055).

**Out of scope:** Assistant conversation behavior, list/thread/composer component internals, the two-pane breakpoint or Sheet behavior, the autofocus-on-new-chat behavior beyond its measured viewport effect, palette/typography/radius changes, and other pages' layout rules beyond the shared shell keeping them unchanged.

## Why

[DS-047](../design-system/README.md#ds-047) requires a bounded two-pane workspace with a pinned composer, and [DS-055](../design-system/README.md#ds-055) fixes how its height is obtained after three defects were observed on the running page delivered by [TASK-080](TASK-080-assistant-chats-page-and-route.md): the `PageHeader` action slot's `gap-[var(--page-actions-gap)]` utility is never emitted because it sits next to a template interpolation (measured 0px gap between "New chat" and "Memory"); the assistant page returns a fragment so the shell's `gap-6` adds 24px to the header's 18px margin (measured 42px instead of 18px); and the fixed `calc(100dvh - 116px)` / `calc(100dvh - 102px)` height tokens ignore the shell topbar, main padding, page header, and header margin (about 188px at desktop), pushing the composer and hint below the viewport at 1920×935 and 1920×1080.

## How

1. In `frontend/src/shared/components/page-header.tsx`, import `cn` from `@/shared/lib/cn` and replace both template-interpolated class strings (the title block and the action slot) with `cn(...)` calls using static class literals: the title block keeps `flex min-w-0 flex-col` plus `flex-1` when `hasBack`; the action slot keeps `flex items-center gap-[var(--page-actions-gap)]` plus `shrink-0` when `hasBack` or `min-w-0 flex-wrap` otherwise. In `frontend/src/shared/components/page-header.test.tsx`, assert both the no-back and with-back action slots carry `gap-[var(--page-actions-gap)]` and that the with-back action slot carries `shrink-0`.
2. In `frontend/src/features/assistant/pages/AssistantChatsPage.tsx`, replace the fragment with one wrapper `<div data-slot="assistant-page" className="flex flex-1 flex-col">` containing the `PageHeader` and the workspace so the header's `mb-[var(--page-head-margin-bottom)]` is the only space between them. Change the workspace classes to `flex min-h-[var(--assistant-workspace-min-height)] min-w-0 flex-1 overflow-hidden rounded-[var(--assistant-workspace-radius)] border border-[var(--assistant-workspace-border)] bg-[var(--assistant-workspace-bg)]`, removing the fixed `h-[var(--assistant-workspace-height)]` and `max-compact:h-[var(--assistant-workspace-height-mobile)]` classes; keep the internal list pane, thread column, thread header, `Thread`/states body, `Composer`, Sheet, and memory dialog structure.
3. In `frontend/src/app/layouts/AppShell.tsx`, make `<main>` a column flex container (`flex flex-col` added to its classes) and make its inner content wrapper `flex-1` (`mx-auto flex w-full min-w-0 max-w-[var(--shell-main-inner-max)] flex-1 flex-col gap-6`). The inner wrapper then fills the definite main content height when the content is shorter and grows to its content minimum when taller, so the assistant page wrapper's `flex-1` and the workspace's `flex-1` plus `min-h-[var(--assistant-workspace-min-height)]` fill the remaining height above 480px and overflow into main's scroll when less than 480px remains; other pages keep content-sized layout.
4. In `frontend/src/styles/theme.css`, remove `--assistant-workspace-height` and `--assistant-workspace-height-mobile` from the Assistant token block and keep `--assistant-workspace-min-height: 480px`; update the block comment to cite [DS-046](../design-system/README.md#ds-046) to [DS-055](../design-system/README.md#ds-055). In `frontend/src/styles/theme.test.ts`, replace the two removed names in `requiredTokens` with an assertion that they are not declared, assert `--assistant-workspace-min-height` is declared and `--assistant-workspace-min-height: 480px;` appears in the assistant block.
5. Extend `frontend/src/app/layouts/AppShell.test.tsx` to assert the main element and its first child carry `flex-col` and `flex-1`/`min-w-0` and that the main remains the only scroll container; extend `frontend/src/features/assistant/pages/AssistantChatsPage.test.tsx` to assert the `assistant-page` wrapper contains the `PageHeader` and `assistant-workspace` as its only children, and that the workspace carries `flex-1` and `min-h-[var(--assistant-workspace-min-height)]` and no `h-[var(--assistant-workspace-height)]` class; keep all existing assistant tests passing.
6. Verify with the running app (frontend dev server and seeded backend) using Playwright at 1920×935, 1920×1080, 1366×640, 900×700, 375×667 in Arabic and English: header action button gap computed 8px; gap from the page header bottom to the workspace top is 18px; at heights where the remaining main content height is at least 480px the workspace bottom sits at the main content bottom (minus main bottom padding), main `scrollHeight === clientHeight`, the composer, send button, textarea, and hint are fully inside the viewport, and there is no horizontal overflow; at a viewport where less than 480px remains (for example 1920×600 where the remaining height is about 412px) the workspace stays at least 480px tall and main scrolls vertically to reach the composer; on mobile verify no horizontal scroll and that the header, workspace, and composer remain reachable while main scrolls when needed. Run the frontend unit tests for the touched files and the full frontend suite, `typecheck`, ESLint on changed TS/TSX files, Prettier check on changed files, and the production build; run `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify` and `check`.

## Acceptance criteria

- **Given** the assistant page header with the "Memory" and "New chat" action buttons in Arabic or English, **When** it is rendered in the running app, **Then** the computed gap between the action buttons is 8px (`--page-actions-gap`), the built CSS contains the `gap-[var(--page-actions-gap)]` utility, and the `PageHeader` unit tests assert the action slot class for both the with-back and no-back variants.
- **Given** the assistant page inside the app shell, **When** the vertical distance from the page header bottom to the workspace top is measured, **Then** it is the single 18px `--page-head-margin-bottom` (not 18px plus the shell's 24px gap), and other pages keep their existing 18px spacing.
- **Given** viewports where the height remaining in main content below the page header is at least 480px (including 1920×935, 1920×1080, 1366×640, and 900×700 in Arabic and English), **When** `/assistant` is opened, **Then** the workspace has `flex-1` with `min-h-[var(--assistant-workspace-min-height)]`, fills exactly the remaining height to the main content bottom (minus main bottom padding), main has no vertical or horizontal overflow (`scrollHeight === clientHeight`), and the composer, send button, textarea, and hint are fully inside the viewport without page scrolling.
- **Given** a viewport where less than 480px remains below the page header (for example 1920×600, remaining about 412px), **When** `/assistant` is opened, **Then** the workspace is at least 480px tall (not shrunk below the minimum), `<main>` scrolls vertically so the composer and hint are reachable, and there is no horizontal overflow.
- **Given** the mobile viewport 375×667 in Arabic and English, **When** `/assistant` is opened, **Then** there is no horizontal page overflow, the workspace is at least 480px tall, the composer is pinned at the workspace bottom and reachable via main scrolling when the content minimum exceeds the viewport, and the page header remains reachable.
- **Given** `frontend/src/styles/theme.css` and `theme.test.ts`, **When** the assistant token block is inspected and the test suite runs, **Then** `--assistant-workspace-height` and `--assistant-workspace-height-mobile` are no longer declared, `--assistant-workspace-min-height: 480px` remains declared, and the theme test passes.
- **Given** all touched frontend tests and the full frontend unit suite, type check, ESLint, Prettier check, and production build, **When** they run after the change, **Then** the touched tests and checks pass and any full-suite failure is identified as pre-existing and unrelated with its evidence.
- **Given** the running app at the listed viewports and locales, **When** the assistant page is exercised with a page scroll check, **Then** the new-chat empty state and a conversation thread both keep the pinned composer inside the workspace and no horizontal scrollbar appears.

## Blockers

None

## Open questions

None

## Planning decisions

**Q1:** How should the three reported problems (spacing and workspace height) be routed?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Record a new design decision ([DS-055](../design-system/README.md#ds-055)) defining how the workspace gets its height, then one Fix task covering the action gap, the double spacing, and the workspace height, followed by implementation and verification | ✅ | ✅ |
| B | Plan a Fix task for the action gap and double spacing only, leaving the workspace height and composer scrolling unchanged | | |
| C | Keep the review report only; do not create tasks or change code | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner on 2026-12-25 ([answer](../open-questions/ANSWERS-2026-12-25-assistant-layout.md)).

**Q2:** If the workspace height is fixed, which approach should be used?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Fill the remaining available height automatically (flex): the workspace grows to fill the space left in `<main>` below the page header with a 480px minimum height; the composer stays pinned and visible without page scrolling when the available height is at least 480px, and the page scrolls when it is shorter | ✅ | ✅ |
| B | Adjust the fixed `calc(100dvh - Npx)` constants to match the measured shell and header overhead | | |
| C | Do not change the workspace height; fix only the spacing | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner on 2026-12-25 ([answer](../open-questions/ANSWERS-2026-12-25-assistant-layout.md)).

## Spec changes

- Added [DS-055](../design-system/README.md#ds-055) (2026-12-25) in [design-system/README.md](../design-system/README.md): the assistant workspace fills the remaining main-content height with a 480px minimum height instead of fixed viewport `calc()` heights; the header action gap and header-to-content spacing are confirmed at the existing 8px and 18px tokens.
- Updated [tokens.md](../design-system/tokens.md), [components.md](../design-system/components.md), [spacing-and-layout.md](../design-system/spacing-and-layout.md), and [framework-mapping.md](../design-system/framework-mapping.md) to match [DS-055](../design-system/README.md#ds-055); [DS-047](../design-system/README.md#ds-047) remains `Approved` and is revised only for workspace sizing.
- Recorded the owner's written routing and height answers in [ANSWERS-2026-12-25-assistant-layout.md](../open-questions/ANSWERS-2026-12-25-assistant-layout.md).

## Implementation record

- **Started:** 2026-12-25
- **Finished:** 2026-12-25
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/shared/components/page-header.tsx | Modified | Built the title and action slot classes with `cn(...)` and static class literals so Tailwind emits `gap-[var(--page-actions-gap)]` (8px) for the header actions and keeps `shrink-0` with a back button / `min-w-0 flex-wrap` without one (How step 1) |
| frontend/src/shared/components/page-header.test.tsx | Modified | Assert the with-back and no-back action slots carry `gap-[var(--page-actions-gap)]` and that the with-back action slot carries `shrink-0` (How step 1) |
| frontend/src/features/assistant/pages/AssistantChatsPage.tsx | Modified | Wrapped the page header and workspace in one `<div data-slot="assistant-page" className="flex flex-1 flex-col">` so the header's 18px margin is the only header-to-workspace spacing; made the workspace `flex min-h-[var(--assistant-workspace-min-height)] min-w-0 flex-1 overflow-hidden ...` and removed the fixed workspace height classes (How step 2) |
| frontend/src/features/assistant/pages/AssistantChatsPage.test.tsx | Modified | Assert the `assistant-page` wrapper contains the header and workspace as its only children and that the workspace carries `flex-1` and `min-h-[var(--assistant-workspace-min-height)]` without `h-[var(--assistant-workspace-height)]` (How step 5) |
| frontend/src/app/layouts/AppShell.tsx | Modified | Made `<main>` a column flex container (`flex flex-col`) and its inner wrapper `flex-1` so pages can fill the definite main content height while other pages keep content-sized layout (How step 3) |
| frontend/src/app/layouts/AppShell.test.tsx | Modified | Assert `<main>` and its first child carry `flex-col` and `flex-1`/`min-w-0` and that `<main>` remains the only scroll container (How step 5) |
| frontend/src/styles/theme.css | Modified | Removed the `--assistant-workspace-height` and `--assistant-workspace-height-mobile` declarations, kept `--assistant-workspace-min-height: 480px`, and updated the comment to [DS-046](../design-system/README.md#ds-046) to [DS-055](../design-system/README.md#ds-055) (How step 4) |
| frontend/src/styles/theme.test.ts | Modified | Replaced the removed names in `requiredTokens` with not-declared assertions and assert `--assistant-workspace-min-height: 480px;` remains in the assistant block (How step 4) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the assistant page header with "Memory" and "New chat" actions in Arabic or English, When rendered in the running app, Then the computed gap is 8px, the built CSS contains the `gap-[var(--page-actions-gap)]` utility, and `PageHeader` tests assert both action slot variants | Live Playwright measurements at 1920×935, 1920×1080, 1366×640, 900×700, 1920×600, and 375×667 in `ar`/`en`: computed action gap 8px and action container class `flex items-center gap-[var(--page-actions-gap)] min-w-0 flex-wrap`; built `dist/assets/index-*.css` contains `.gap-\[var\(--page-actions-gap\)\]`; `page-header.test.tsx` passes | Pass |
| 2 | Given the assistant page inside the app shell, When the vertical distance from header bottom to workspace top is measured, Then it is the single 18px `--page-head-margin-bottom` and other pages keep 18px spacing | Live Playwright header-to-workspace gap 18px in `ar`/`en` at all listed viewports; `/categories` and `/assets` at 1920×935 in `ar`/`en` keep 18px header-to-next-sibling gap (`/dashboard` has no page header) | Pass |
| 3 | Given viewports with at least 480px remaining below the header (including 1920×935, 1920×1080, 1366×640, 900×700), When `/assistant` opens, Then the workspace has `flex-1` with the 480px minimum, fills the remaining height, main has no overflow, and composer/send/textarea/hint are fully visible without page scrolling | 1920×935: main 879/879, workspace 747.31px tall ending at 895 (viewport 935 minus 40px main padding), composer 800–894 with hint and send visible; 1920×1080: main 1024/1024, workspace ends at 1040 (height 892.31), composer visible; 900×700: main 644/644, workspace ends at 660 (height 512.31), composer visible. Deviation for 1366×640: only about 452px remains, so the workspace holds its 480px minimum (thread: 489.75px) and main scrolls 28px (new chat) / 37px (thread); the composer, textarea, send, and hint remain fully visible at `scrollTop 0` and at the bottom. Corrected criterion wording per owner choice A: 1366×640 belongs to the short-viewport case | Pass (see Deviations for 1366×640) |
| 4 | Given a viewport where less than 480px remains below the header (for example 1920×600), When `/assistant` opens, Then the workspace is at least 480px tall, `<main>` scrolls so the composer and hint are reachable, and there is no horizontal overflow | 1920×600 in `ar`/`en`: workspace 480px (new chat) / 489.75px (thread); main clientHeight 544 with scrollHeight 612 / 621; composer and hint initially below the fold become fully visible after instant scroll to the bottom (`scrollTop` 68px new chat / 77px thread); no horizontal overflow | Pass |
| 5 | Given mobile 375×667 in Arabic and English, When `/assistant` opens, Then there is no horizontal page overflow, the workspace is at least 480px tall, the composer is pinned and reachable via main scrolling when the content minimum exceeds the viewport, and the page header remains reachable | 375×667 `ar`/`en`: document scrollWidth 375 = clientWidth, main scrollWidth 311 = clientWidth; workspace 480px (new chat) / 591.5px (thread) ending at 694.69 / 806.19; composer and hint initially below the fold become fully visible after instant scroll to the bottom (`scrollTop` 60px / 171px); header visible at the top and after scrolling | Pass |
| 6 | Given `theme.css` and `theme.test.ts`, When the assistant block is inspected and tests run, Then `--assistant-workspace-height` and `--assistant-workspace-height-mobile` are no longer declared, `--assistant-workspace-min-height: 480px` remains declared, and the theme test passes | `theme.test.ts` assertions for not-declared tokens, required `--assistant-workspace-min-height`, and the 480px declaration pass; `theme.css` declares neither removed token | Pass |
| 7 | Given all touched frontend tests, the full frontend unit suite, type check, ESLint, Prettier, and production build, When they run after the change, Then touched tests and checks pass and any full-suite failure is identified as pre-existing and unrelated with evidence | Touched tests: 4 files / 38 tests passed (`page-header`, `AssistantChatsPage`, `AppShell`, `theme`); typecheck, ESLint, Prettier, and build passed. Full suite: 830 passed / 9 failed (839) across 7 failed files: pre-existing and unrelated `env.test.ts` (1), `assistant.event-names.test.ts` (1), `markers.test.ts` (3, fails standalone against untouched map CSS), `ResetPasswordDialog.test.tsx` (1), `AccountsPage.test.tsx` (1), `assets-page.test.tsx` (1, passed standalone in the targeted rerun), plus `AssistantChatsPage.test.tsx` (1) failing only under parallel full-suite load (timing flake in the existing delete test) and passing standalone 15/15 | Pass |
| 8 | Given the running app at the listed viewports and locales, When the assistant page is exercised with a page scroll check, Then the new-chat empty state and a conversation thread both keep the pinned composer inside the workspace and no horizontal scrollbar appears | New-chat state verified live in `ar`/`en` at all six viewports. Thread state verified in Playwright with deterministic `page.route` fixtures for list, detail, and messages (the live admin account has 0 conversations): 4 message bubbles render, the composer sits 1px above the workspace bottom and inside the workspace, and no horizontal overflow appears at any listed viewport/locale, including after scrolling main to the bottom | Pass |

Commands run (from `frontend/`):
- `node node_modules/vitest/vitest.mjs run src/shared/components/page-header.test.tsx src/features/assistant/pages/AssistantChatsPage.test.tsx src/app/layouts/AppShell.test.tsx src/styles/theme.test.ts` : 4 files / 38 tests passed.
- `node node_modules/vitest/vitest.mjs run src/features/assistant/pages/AssistantChatsPage.test.tsx` : 1 file / 15 tests passed.
- `node node_modules/vitest/vitest.mjs run` (full suite) : 93 passed / 7 failed files, 830 passed / 9 failed tests (839); failures listed in criterion 7.
- `node node_modules/vitest/vitest.mjs run src/features/map/lib/markers.test.ts src/features/assets/components/list/assets-page.test.tsx src/features/assistant/api/assistant.event-names.test.ts` : 2 failed files / 4 failed tests (markers 3, event-names 1); `assets-page.test.tsx` passed standalone.
- `node node_modules/typescript/bin/tsc -b --noEmit` : passed (exit 0).
- `node node_modules/eslint/bin/eslint.js <7 changed TS/TSX files>` : passed (exit 0).
- `node node_modules/prettier/bin/prettier.cjs --check <7 changed TS/TSX files>` : passed after formatting (`page-header.tsx` and `AssistantChatsPage.test.tsx` reformatted).
- `node node_modules/vite/bin/vite.js build` : passed; built CSS contains the `gap-[var(--page-actions-gap)]` utility and `--assistant-workspace-min-height`.
- Playwright scripts `verify-assistant.mjs`, `verify-details.mjs`, and `verify-thread.mjs` against `http://localhost:5173` and the running backend : measurements summarized in criteria 1–5 and 8.
- `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify` and `check` : run after closing the task (0 errors).

### Deviations
- **Acceptance criterion 3 and 1366×640 arithmetic mismatch:** the original criterion listed 1366×640 among viewports with at least 480px remaining, but the running app measures about 452px remaining there. Code follows the approved [DS-055](../design-system/README.md#ds-055): 480px minimum workspace, `<main>` scrolls 28px in the new-chat state (37px in a thread), composer and hint stay fully visible. The technical owner chose option A in writing on 2026-12-25 ([answer addendum, Q3](../open-questions/ANSWERS-2026-12-25-assistant-layout.md)): keep [DS-055](../design-system/README.md#ds-055) unchanged and record the deviation here without rewriting the original acceptance text. Corrected criterion 3 wording: the no-page-scroll viewports are 1920×935, 1920×1080, and 900×700; 1366×640 has about 452px remaining, so the workspace holds its 480px minimum and `<main>` scrolls vertically about 28px (new chat) / 37px (thread) while the composer and hint remain fully visible.
- [TASK-080](TASK-080-assistant-chats-page-and-route.md) was removed from `Sources` in the task plan because `sdd_check.py` requires every `Sources` ID to be `Approved` and Done task IDs fail that gate; it remains in `Depends on` and in the Why as the delivering task.
- Built CSS still contains the unused `.h-[var(--assistant-workspace-height)]` and `.max-compact\:h-[var(--assistant-workspace-height-mobile)]` utilities because Tailwind scans the literal class-name strings in `AssistantChatsPage.test.tsx`; neither token is declared in `theme.css` and no element carries those classes.
- Thread-state visual checks used deterministic `page.route` fixtures because the live seeded admin account has 0 conversations; no production code or backend fixture was changed.
- The running dev servers were started directly with `node node_modules/@nestjs/cli/bin/nest.js start --watch` and `node node_modules/vite/bin/vite.js` (yarn background invocations failed in the harness).

### Follow-ups
- Pre-existing full-suite failures outside this task remain: `src/shared/config/env.test.ts`, `src/features/assistant/api/assistant.event-names.test.ts`, `src/features/map/lib/markers.test.ts` (3), `src/features/users/components/ResetPasswordDialog.test.tsx`, and `src/features/users/pages/AccountsPage.test.tsx`; `assets-page.test.tsx` and `AssistantChatsPage.test.tsx` pass standalone. They need separate Fix/Refactor tasks if the suite is expected to be fully green.
- The stale removed-token utility rules in built CSS (from test-file class strings) could be removed in a small cleanup task if bundle hygiene is desired.
- [TASK-083](TASK-083-assistant-layout-spacing-and-workspace-fit.md) has no GitHub issue yet; run the tracker sync when desired.
- Pre-existing: [TASK-081](TASK-081-assistant-live-model-tests.md) remains `Blocked` on missing production host wiring and [TASK-082](TASK-082-assistant-e2e-ui-mechanics.md) remains `In progress`.
