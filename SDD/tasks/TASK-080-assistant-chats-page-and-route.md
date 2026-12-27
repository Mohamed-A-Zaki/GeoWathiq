# TASK-080: Build the assistant chats page, route, navigation entry, and URL chat state

- **Status:** Done
- **Date:** 2026-12-25
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Build
- **Depends on:** [TASK-074](TASK-074-assistant-design-tokens-and-i18n.md), [TASK-075](TASK-075-assistant-api-client-and-streaming-hooks.md), [TASK-076](TASK-076-assistant-conversation-list-components.md), [TASK-077](TASK-077-assistant-thread-composer-components.md), [TASK-078](TASK-078-assistant-pending-action-card.md), [TASK-079](TASK-079-assistant-memory-dialog.md)
- **Blocked by:** None
- **Sources:** [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-053](../prds/PRD-053-ai-assistant-per-user-chats-page.md), [PRD-054](../prds/PRD-054-ai-assistant-shared-memory.md), [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [DS-046](../design-system/README.md#ds-046), [DS-047](../design-system/README.md#ds-047), [DS-051](../design-system/README.md#ds-051), [ARCH-031](../ARCHITECTURE.md#arch-031), [ARCH-039](../ARCHITECTURE.md#arch-039), [ARCH-056](../ARCHITECTURE.md#arch-056), [ARCH-057](../ARCHITECTURE.md#arch-057)
- **Touches:** frontend/src/app/router.tsx, frontend/src/app/guards/route-manifests.ts, frontend/src/app/layouts/navigation.ts, frontend/src/features/assistant/pages/, frontend/src/features/assistant/index.ts
- **Thread:** None
- **Issue:** [#188](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/188)

## What

Assemble the `/assistant` chats page from the conversation list, thread/composer, pending-action card, and memory dialog components; synchronize the active conversation with the `?chat=<conversationId>` URL; handle invalid or foreign chat ids with a non-disclosing unavailable state; and add the route manifest entry, both-role access, and sidebar navigation item.

**Out of scope:** Component internals ([TASK-076](TASK-076-assistant-conversation-list-components.md) to [TASK-079](TASK-079-assistant-memory-dialog.md)); API layer and SSE parsing ([TASK-075](TASK-075-assistant-api-client-and-streaming-hooks.md)); backend endpoints; any admin-only restriction or extra role (both roles have access per [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md)); E2E tests ([TASK-082](TASK-082-assistant-e2e-ui-mechanics.md)).

## Why

[ARCH-056](../ARCHITECTURE.md#arch-056), [ARCH-057](../ARCHITECTURE.md#arch-057), [ARCH-031](../ARCHITECTURE.md#arch-031), and [ARCH-039](../ARCHITECTURE.md#arch-039) require feature-manifest routing/guards and role-aware navigation; [DS-046](../design-system/README.md#ds-046) and [DS-047](../design-system/README.md#ds-047) place the sidebar item with `sparkles` after Dashboard for both roles and define the two-pane workspace; planning Q3 fixed the `/assistant?chat=<conversationId>` URL state and the non-disclosing unavailable state.

## How

1. Add the `/assistant` route to the existing router and route manifest for both `system_admin` and `viewer`, with the same authenticated-shell guard and localized page/sidebar labels from `assistant.*` ("AI assistant" / "المساعد الذكي"). Add the sidebar item with the `sparkles` icon placed after Dashboard for both roles per [DS-046](../design-system/README.md#ds-046), highlighting when active and responsive in the existing mobile navigation.
2. Create the assistant page under `frontend/src/features/assistant/pages/` and export only the feature's public entry through `features/assistant/index.ts`. Compose the two-pane workspace per [DS-047](../design-system/README.md#ds-047) inside a bounded bordered workspace with independent list/thread scroll (scoped exception to [DS-025](../design-system/README.md#ds-025)), pinned composer, header with the Memory secondary button opening [TASK-079](TASK-079-assistant-memory-dialog.md)'s dialog, and at ≤980px the conversation list in [TASK-076](TASK-076-assistant-conversation-list-components.md)'s Sheet with a trigger in the header/thread.
3. URL state per planning Q3: read `chat` from the query string; when present load that conversation via the messages/conversation query; selecting a conversation, sending the first message (new chat), rename/delete/clear behavior update the URL with router navigation (`/assistant?chat=<id>` for an active chat, `/assistant` for no chat) using replace where appropriate so Back does not loop; deleting the active conversation clears `chat`; opening `/assistant` with no chat shows the new-chat empty state and the composer; sending the first message uses the create SSE flow, shows the optimistic user bubble, then sets `chat=<new id>` once the backend returns it (or after the first event that carries it) without losing the in-flight stream.
4. Handle a `chat` id that is missing, invalid, or belongs to another user (404/non-disclosing error): show a localized non-disclosing "chat unavailable" state (does not reveal whether it exists or belongs to someone else, no crash, no previous user's data), clear or keep the URL per the existing router pattern, and never show cached transcript for a foreign id. Handle assistant-unavailable responses with the localized unavailable state and manual retry; on 401 follow the existing session handling.
5. Wire send/streaming to [TASK-077](TASK-077-assistant-thread-composer-components.md)'s composer and [TASK-076](TASK-076-assistant-conversation-list-components.md)'s list with the [TASK-075](TASK-075-assistant-api-client-and-streaming-hooks.md) hooks: user message appears immediately, deltas stream into one assistant bubble, proposal events append a pending-action card ([TASK-078](TASK-078-assistant-pending-action-card.md)) mapped by pending action id, terminal result/error updates the card/thread, and conversation list query invalidates so new chats/titles appear. Prevent sending while streaming; stop/abort stream on conversation change or page unmount. Ensure no automatic retry of a failed turn.
6. Ensure the page is fully responsive, RTL/LTR-safe, keyboard accessible, and uses only `assistant.*` i18n keys and approved tokens/components. No user id or conversation owner is taken from URL/body for authorization; the backend scopes by session.
7. Add colocated Vitest/RTL page tests (router memory) covering: route accessible to both roles and guarded when signed out; sidebar item visibility/placement/label; no-chat empty state, send creates via first-turn flow and updates URL to new id; selecting a chat sets `?chat=` and loads transcript; invalid/foreign id shows non-disclosing unavailable state without cached data; assistant-unavailable state and manual retry; proposal event renders a pending-action card and its confirm updates the card; mobile list Sheet; Memory button opens dialog; streaming disabled composer and abort on switching chat; delete active clears URL.
8. Run the page/feature tests and existing router/navigation tests, frontend type check, lint on changed files, and format check; run `sdd_check.py linkify` and `check` after recording the result.

## Acceptance criteria

- **Given** a signed-in System Admin or Viewer, **When** they view the shell, **Then** the AI assistant sidebar item with the `sparkles` icon appears after Dashboard with the localized label, and `/assistant` opens the two-pane chats page inside the authenticated shell; **Given** an unauthenticated visitor, **Then** the route is guarded as unauthorized.
- **Given** `/assistant` with no `chat`, **When** the page loads, **Then** the new-chat empty state and composer appear; **When** the user sends a first message, **Then** the first-turn SSE stream starts, the user message and streaming reply render, and the URL updates to `/assistant?chat=<newConversationId>` without losing the stream.
- **Given** `/assistant?chat=<id>` for an owned conversation, **When** the page loads, **Then** the list highlights it, the transcript loads in order with any pending-action cards, and the list/thread scroll independently with a pinned composer on desktop and a list Sheet at ≤980px.
- **Given** `/assistant?chat=<id>` with an invalid, missing, or another user's conversation, **When** the lookup fails, **Then** a localized non-disclosing chat-unavailable state appears with no transcript from any other chat or user, and no error stack or existence leak.
- **Given** a streamed `proposal` event, **When** it arrives, **Then** a pending-action card for that id appears in the thread and its Confirm/Cancel actions call the backend endpoints and reconcile the card; **Given** a failed turn, **Then** the inline error and manual Retry are shown with no automatic retry.
- **Given** the assistant is not configured/unavailable, **When** a turn or memory request is attempted, **Then** the localized unavailable state is shown and the rest of the app continues to work.
- **Given** the Memory button, **When** activated, **Then** the memory dialog opens for the current user; **Given** switching conversations or unmounting mid-stream, **Then** the active stream is aborted and no cross-chat state leaks.
- **Given** the colocated page tests and existing router/navigation tests, frontend type check, lint on changed files, and format check, **When** they run, **Then** all pass.

## Blockers

None

## Open questions

None

## Planning decisions

**Q3:** How should the chats page keep the selected conversation in the URL?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | `/assistant?chat=<conversationId>`; selecting/changing chat updates the query string; an invalid or foreign id shows the unavailable state without disclosure (Recommended) | ✅ | ✅ |
| B | `/assistant/:conversationId` path parameter | | |
| C | Keep selection only in component state, no URL | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner on 2026-12-24 (chat).

## Spec changes

None

## Implementation record

- **Started:** 2026-12-25
- **Finished:** 2026-12-25
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/features/assistant/pages/AssistantChatsPage.tsx | Created | Two-pane `/assistant` chats page composing the conversation list, mobile Sheet, thread/composer, pending-action cards, and Memory dialog; synchronizes `?chat=<conversationId>` with replace navigation on create, clears the query on delete/new chat, treats missing/invalid/foreign ids as the non-disclosing unavailable state, maps `ASSISTANT_UNAVAILABLE` to a localized manual-retry state, wires assistant turn streaming and failures without auto retry, and uses only `assistant.*` keys and approved tokens/primitives (How steps 2-6) |
| frontend/src/features/assistant/pages/AssistantChatsPage.test.tsx | Created | 15 colocated Vitest/RTL tests covering both-role route access and signed-out guarding, sidebar placement/label/icon/active state, no-chat empty state and first-turn URL update without stream loss, owned chat loading/order/active highlight/desktop panes, foreign and validation-invalid non-disclosing unavailable states with no cached transcript leak, assistant-unavailable manual retry, failed-turn inline error/manual retry with no automatic retry, proposal confirm/cancel cards, streaming composer disabled and abort on chat switch/unmount, mobile list Sheet, Memory dialog, and active-chat delete clearing the URL (How step 7) |
| frontend/src/features/assistant/routes.tsx | Created | Feature route manifest entry for `/assistant` available to `system_admin` and `viewer`, consumed by the existing route-discovery glob (How step 1) |
| frontend/src/features/assistant/index.ts | Created | Public assistant feature entry exporting `AssistantChatsPage` and `routes` (How step 2) |
| frontend/src/app/layouts/navigation.ts | Modified | Added the `assistant` navigation item after Dashboard with the `sparkles` icon for both roles, selected via `assistant.sidebarLabel`, and extended `NavigationKey`/`NavigationItem` with optional label namespace/key fields (How step 1) |
| frontend/src/app/layouts/AppShell.tsx | Modified | Sidebar navigation resolves an item's optional `labelNamespace`/`labelKey` before falling back to `nav.<key>` so the assistant entry uses `assistant.*` labels (How step 1) |
| frontend/src/app/layouts/AppShell.test.tsx | Modified | Updated existing navigation expectations for the new AI assistant entry (six admin links, four viewer links, Arabic label) |
| frontend/src/app/router.test.tsx | Modified | Updated existing viewer shell navigation expectation to include `/assistant` |
| frontend/src/app/guards/route-manifests.test.tsx | Modified | Updated existing viewer shell navigation expectation to include `/assistant` |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a signed-in System Admin or Viewer, When they view the shell, Then the AI assistant sidebar item with the `sparkles` icon appears after Dashboard with the localized label, and `/assistant` opens the two-pane chats page inside the authenticated shell; Given an unauthenticated visitor, Then the route is guarded as unauthorized | `AssistantChatsPage.test.tsx > renders /assistant inside the shell for viewer/system_admin with the sparkles entry after Dashboard`; `redirects an unauthenticated visitor away from /assistant to /login`; `AppShell.test.tsx` and `route-manifests.test.tsx` navigation expectations | Pass |
| 2 | Given `/assistant` with no `chat`, When the page loads, Then the new-chat empty state and composer appear; When the user sends a first message, Then the first-turn SSE stream starts, the user message and streaming reply render, and the URL updates to `/assistant?chat=<newConversationId>` without losing the stream | `AssistantChatsPage.test.tsx > shows the new-chat empty state, starts the create stream, and updates the URL without losing the stream` | Pass |
| 3 | Given `/assistant?chat=<id>` for an owned conversation, When the page loads, Then the list highlights it, the transcript loads in order with any pending-action cards, and the list/thread scroll independently with a pinned composer on desktop and a list Sheet at <=980px | `AssistantChatsPage.test.tsx > loads an owned conversation from ?chat= with active highlight, ordered transcript, and desktop panes`; `opens the conversation list in the Sheet from the compact trigger and selects a conversation`; proposal card tests for streamed pending actions | Pass |
| 4 | Given `/assistant?chat=<id>` with an invalid, missing, or another user's conversation, When the lookup fails, Then a localized non-disclosing chat-unavailable state appears with no transcript from any other chat or user, and no error stack or existence leak | `AssistantChatsPage.test.tsx > shows a non-disclosing unavailable state for a foreign chat id without leaking previous transcript`; `treats a validation-invalid chat id as the same non-disclosing unavailable state` | Pass |
| 5 | Given a streamed `proposal` event, When it arrives, Then a pending-action card for that id appears in the thread and its Confirm/Cancel actions call the backend endpoints and reconcile the card; Given a failed turn, Then the inline error and manual Retry are shown with no automatic retry | `AssistantChatsPage.test.tsx > renders a streamed proposal card and updates it after confirm calls the backend`; `cancels a streamed proposal card and updates it after the backend responds`; `keeps a failed turn inline with manual Retry and never retries automatically` | Pass |
| 6 | Given the assistant is not configured/unavailable, When a turn or memory request is attempted, Then the localized unavailable state is shown and the rest of the app continues to work | `AssistantChatsPage.test.tsx > shows the assistant-unavailable state for failed loads and retries only manually`; Memory dialog integration test; `MemoryDialog.test.tsx` unavailable coverage from [TASK-079](TASK-079-assistant-memory-dialog.md) | Pass |
| 7 | Given the Memory button, When activated, Then the memory dialog opens for the current user; Given switching conversations or unmounting mid-stream, Then the active stream is aborted and no cross-chat state leaks | `AssistantChatsPage.test.tsx > opens the controlled Memory dialog from the page header button`; `disables the composer while streaming and aborts on chat switch and unmount`; `clears ?chat= when the active conversation is deleted` | Pass |
| 8 | Given the colocated page tests and existing router/navigation tests, frontend type check, lint on changed files, and format check, When they run, Then all pass | Targeted page/router/nav tests: 4 files / 48 tests passed; assistant feature run: 19/20 files and 186/187 tests passed with only the pre-existing `assistant.event-names.test.ts` failure outside this task; typecheck, ESLint, and Prettier checks passed | Pass |

Commands run (from `frontend/`):
- `yarn test --run src/features/assistant/pages/AssistantChatsPage.test.tsx` : 1 file / 15 tests passed.
- `yarn test --run src/features/assistant src/app/layouts/AppShell.test.tsx src/app/router.test.tsx src/app/guards/route-manifests.test.tsx` : 19/20 files, 186/187 tests passed; the only failure is the pre-existing `api/assistant.event-names.test.ts` static check against literal `"error"`/`"proposal"`/`"result"` strings in existing component files outside this task's Touches (`components/conversation-dialogs/*`, `components/thread/*`); the new page/route files do not contribute violations.
- `yarn test --run src/features/assistant/pages/AssistantChatsPage.test.tsx src/app/layouts/AppShell.test.tsx src/app/router.test.tsx src/app/guards/route-manifests.test.tsx` : 4 files / 48 tests passed.
- `yarn typecheck` : passed.
- `yarn eslint src/features/assistant/pages/AssistantChatsPage.tsx src/features/assistant/pages/AssistantChatsPage.test.tsx src/features/assistant/routes.tsx src/features/assistant/index.ts src/app/layouts/navigation.ts src/app/layouts/AppShell.tsx src/app/layouts/AppShell.test.tsx src/app/router.test.tsx src/app/guards/route-manifests.test.tsx` : passed.
- `yarn prettier --check <same changed files>` : passed after formatting.

### Deviations
- The route entry was added through a new feature manifest `frontend/src/features/assistant/routes.tsx` that the existing `router.tsx` / `route-manifests.ts` `import.meta.glob` discovers, matching the existing feature pattern, instead of editing `router.tsx` or `route-manifests.ts`.
- The assistant sidebar label is resolved through new optional `labelNamespace`/`labelKey` fields on `NavigationItem` and `AppShell.tsx` so the item uses `assistant.sidebarLabel`; this required touching `AppShell.tsx`, which was not listed in the task's Touches.
- Existing navigation expectations in `AppShell.test.tsx`, `router.test.tsx`, and `route-manifests.test.tsx` were updated for the required new sidebar entry (also outside the listed Touches).
- Invalid/foreign `?chat=` ids keep the URL unchanged and show the non-disclosing unavailable state, per the approved planning Q3 option A; the unavailable state renders both the thread header title and the alert heading with the localized `conversationUnavailable.*` copy.
- A persisted/live proposal whose operation, status, or expiry is missing falls back to its plain summary text instead of rendering an incomplete pending-action card.

### Follow-ups
- The pre-existing `assistant.event-names.test.ts` static failure remains in existing assistant component files from earlier tasks and needs a separate Fix/Refactor task if that test is expected to pass across the feature.
- [TASK-082](TASK-082-assistant-e2e-ui-mechanics.md) remains `Ready` but still depends on [TASK-073](TASK-073-assistant-sse-messages-endpoint.md), which is `In progress`.
