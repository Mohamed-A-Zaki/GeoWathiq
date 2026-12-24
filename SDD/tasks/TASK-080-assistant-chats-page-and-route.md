# TASK-080: Build the assistant chats page, route, navigation entry, and URL chat state

- **Status:** Ready
- **Date:** 2026-12-24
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
