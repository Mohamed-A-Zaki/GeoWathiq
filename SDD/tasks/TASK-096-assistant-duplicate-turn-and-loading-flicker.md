# TASK-096: Fix duplicate assistant turn and loading flicker

- **Status:** Done
- **Date:** 2026-12-26
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Fix
- **Depends on:** [TASK-080](TASK-080-assistant-chats-page-and-route.md)
- **Blocked by:** None
- **Sources:** [PRD-053](../prds/PRD-053-ai-assistant-per-user-chats-page.md), [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [DS-048](../design-system/README.md#ds-048), [DS-053](../design-system/README.md#ds-053), [TDR-031](../tdrs/TDR-031-assistant-sse-streaming-api.md), [ARCH-057](../ARCHITECTURE.md#arch-057)
- **Touches:** frontend/src/features/assistant/pages/AssistantChatsPage.tsx, frontend/src/features/assistant/pages/AssistantChatsPage.test.tsx, frontend/src/features/assistant/components/thread/Thread.tsx, frontend/src/features/assistant/components/thread/Thread.test.tsx
- **Thread:** None
- **Issue:** [#203](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/203)

## What

Fix the assistant chats page so a sent message and its inline error alert render once, and so loading a chat transcript never replaces a visible live turn with the loading skeleton. Reuse the existing thread, composer, streaming hook, and SSE contract. No backend, schema, API, or spec changes.

## Why

The owner reported on 2026-12-26 that sending one message shows the user bubble twice with duplicate error boxes, and the content flashes, disappears, then reappears when navigation or loading starts after sending. Root causes confirmed in the frontend: `Thread` always renders the loading skeleton when `isLoading` is true even while live turn content exists, and `AssistantChatsPage` combines the optimistic live turn with the newly persisted failed turn rows after the terminal `done` navigates to the new chat, because the failed `handleSend` keeps live state while the transcript query loads the same user and error events.

## How

1. In `Thread`, render the loading skeleton only when the transcript is loading and no live turn content exists, so an active or failed live turn stays visible while the persisted transcript loads.
2. In `AssistantChatsPage`, capture the highest persisted message `seq` when starting a turn from a clean state (`0` for a new chat), and while `showLiveTurn` is true filter out persisted messages above that baseline. Keep that baseline while retrying the same failed turn, and let it clear with the live state after a successful turn resets. This hides newly persisted rows for the optimistic turn without affecting earlier history.
3. Add deterministic Vitest/RTL regressions in `Thread.test.tsx` and `AssistantChatsPage.test.tsx` for a failed first turn while its transcript is loading and after the persisted rows resolve, and for a successful first-turn navigation while its transcript loads. Keep manual Retry behavior and no automatic retry.
4. Run the targeted and full frontend assistant test suites, TypeScript, ESLint, and Prettier on the changed files. Verify every acceptance criterion and record the results.

## Acceptance criteria

- **Given** a first assistant message fails and its new conversation transcript is still loading, **When** the terminal `done` navigates to the chat and the stream rejects, **Then** the user message appears once, one localized inline error alert appears with exactly one manual Retry button, and no loading skeleton replaces the live turn.
- **Given** the failed turn's persisted transcript later resolves, **When** the transcript renders, **Then** the user message and error alert still appear exactly once (no persisted/live duplicate), the manual Retry stays available, and no automatic retry happens.
- **Given** a successful first message navigates to its new chat while the transcript query is still loading, **When** the navigation and query settle, **Then** the live reply stays visible without a skeleton flash or duplicate bubbles, and after the stream settles the persisted transcript is shown once.
- **Given** the existing assistant behavior, **When** the frontend assistant tests and quality checks run, **Then** existing thread, page, hook, and error/retry behavior tests still pass, and no backend, API, or spec file changes.

## Blockers

None

## Open questions

None

## Planning decisions

Technical owner, 2026-12-26, written project chat, translated from Arabic (bug report and route choice): sending one message shows the user message twice with error boxes, and content flashes, disappears, then reappears during loading; the owner chose "New Fix task TASK-096 (Recommended)" under [FEAT-005](../features/FEAT-005-ai-assistant.md) to implement the UI fix and add duplicate/flicker regression tests. Existing approved [PRD-053](../prds/PRD-053-ai-assistant-per-user-chats-page.md), [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [DS-048](../design-system/README.md#ds-048), and [DS-053](../design-system/README.md#ds-053) behavior applies.

## Spec changes

None

## Implementation record

- **Started:** 2026-12-26
- **Finished:** 2026-12-26
- **Result:** Done

### Files

| Path | Change | Purpose |
|---|---|---|
| frontend/src/features/assistant/components/thread/Thread.tsx | Adjust | Render the loading skeleton only when `isLoading && !hasLiveContent`, keeping a visible live/streaming/failed turn on screen while the transcript loads. |
| frontend/src/features/assistant/pages/AssistantChatsPage.tsx | Adjust | Capture the highest persisted message `seq` when starting a turn from a clean state and filter newer persisted rows while the live turn is shown, so newly persisted rows for the optimistic turn do not duplicate it during failure or first-turn navigation; keep the baseline across a retry of the same failed turn. |
| frontend/src/features/assistant/components/thread/Thread.test.tsx | Adjust | Add a regression test that a failed or streaming live turn stays visible with one error alert and one manual Retry instead of the loading skeleton while `isLoading` is true. |
| frontend/src/features/assistant/pages/AssistantChatsPage.test.tsx | Adjust | Add deterministic deferred-query regressions for a failed first turn (one user bubble, one error alert, one Retry, no skeleton while loading and after persisted rows resolve) and a successful first-turn navigation (live content stays visible without skeleton or duplicates while loading, then persisted transcript appears once). |

### Verification

| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Failed first message while the new transcript loads: user message once, one localized inline error alert with one manual Retry, no skeleton replacing the live turn | `AssistantChatsPage.test.tsx` "renders a failed first turn once and keeps it visible while its transcript loads" and `Thread.test.tsx` "keeps a failed or streaming live turn visible instead of the skeleton while the transcript loads" | Pass. Regression tests first failed on the skeleton replacing live content, then on duplicate user bubbles after persisted rows resolved; both pass after the fix. |
| 2 | After the failed turn's persisted transcript resolves: still one user bubble and one error alert, manual Retry available, no automatic retry | Same page regression plus existing `AssistantChatsPage.test.tsx` "keeps a failed turn inline with manual Retry and never retries automatically" and Playwright `e2e/assistant.spec.ts` "inline error alert offers manual Retry and never retries automatically" | Pass. 29 targeted Vitest tests passed; the Playwright mechanics suite passed 19/19, including single Retry flow and no auto-retry after 700 ms. |
| 3 | Successful first-turn navigation while loading: live reply visible without skeleton flash or duplicates, persisted transcript shown once after the stream settles | `AssistantChatsPage.test.tsx` "keeps a successful first turn visible while navigation loads and shows the persisted transcript once after it settles" plus existing "shows the new-chat empty state, starts the create stream, and updates the URL without losing the stream" | Pass. Targeted page/thread suite 29/29 passed. |
| 4 | Existing thread, page, hook, and error/retry behavior tests pass; quality checks pass; no backend/API/spec changes | `yarn test --run src/features/assistant/pages/AssistantChatsPage.test.tsx src/features/assistant/components/thread/Thread.test.tsx`; `yarn test --run src/features/assistant`; `yarn typecheck`; `yarn lint`; Prettier check on the four changed files; `yarn build`; `yarn test:e2e -- e2e/assistant.spec.ts` | Pass for all relevant checks: targeted 29/29, assistant suite 156/157 (the single failure is the pre-existing unrelated static `assistant.event-names.test.ts` scan described in Follow-ups), typecheck pass, ESLint pass, Prettier pass, build pass, Playwright assistant mechanics 19/19 pass. No backend, API, or spec files changed. |

From `frontend`, ran `yarn test --run src/features/assistant/pages/AssistantChatsPage.test.tsx src/features/assistant/components/thread/Thread.test.tsx`, `yarn test --run src/features/assistant`, `yarn typecheck`, `yarn lint`, `yarn build`, and `node_modules/.bin/prettier.cmd --check` on the four changed files. From the repository root, ran `yarn test:e2e -- e2e/assistant.spec.ts` (19 passed).

### Deviations

None.

### Follow-ups

- Pre-existing unrelated failure: `assistant.event-names.test.ts` reports 16 literal `"proposal"`, `"result"`, and `"error"` occurrences in unchanged HEAD code (`Thread.tsx`, `ThreadEvent.tsx`, `thread.types.ts`, `thread.utils.ts`, and the conversation dialogs) because transcript/thread kind names overlap SSE event names. It is outside this Fix task's scope and Touches; triage as a separate Fix task to narrow the scanner or share constants.
- Live browser verification of the assistant flows remains owned by [TASK-091](TASK-091-assistant-live-model-tests-local-serve.md), still `Blocked` on Groq Cloud HTTP 429; the deterministic tests here prove the frontend duplicate/flicker behavior only.
- `e2e/assistant.spec.ts` remains owned by [TASK-082](TASK-082-assistant-e2e-ui-mechanics.md) and was not modified here to keep `Touches` disjoint; consider adding exact duplicate-count assertions in that test under a [TASK-082](TASK-082-assistant-e2e-ui-mechanics.md) follow-up.
