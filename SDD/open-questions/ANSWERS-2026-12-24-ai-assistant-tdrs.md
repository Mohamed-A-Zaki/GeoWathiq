# Owner answer - AI assistant technical decisions (TDRs) - 2026-12-24

- **Status:** Recorded
- **Date:** 2026-12-24
- **Answered by:** Technical owner (project owner in the OpenCode session)
- **Channel:** Written choice answers in structured choice prompts in the OpenCode session (Egyptian Arabic)
- **Related:** [FEAT-005](../features/FEAT-005-ai-assistant.md), [TDR-025](../tdrs/TDR-025-assistant-opencode-sdk-embedded-runtime.md) to [TDR-033](../tdrs/TDR-033-assistant-live-model-testing.md), [TDRs index](../tdrs/README.md), [AI assistant PRD answers](ANSWERS-2026-12-24-ai-assistant.md)
- **Baseline:** v2 (new addition)

> A recommendation is not a decision. The answers below are the technical owner's written choices for the AI assistant technical decisions, recorded as [TDR-025](../tdrs/TDR-025-assistant-opencode-sdk-embedded-runtime.md) to [TDR-033](../tdrs/TDR-033-assistant-live-model-testing.md).

## Research notes before the questions

- Current OpenCode version in the environment: `opencode v2.6.3`; npm latest `@opencode/sdk` 2.6.7 and `@opencode/client` 2.6.7 (OpenCode V2), legacy `@opencode-ai/sdk` 1.19.6.
- Per the OpenCode V2 SDK docs, `@opencode/sdk` hosts OpenCode in-process with no HTTP listener, while `@opencode/client` connects to a running `opencode serve` server.
- OpenCode Console lists free chat models including `opencode/deepseek-v4.1-flash-free`, `opencode/big-pickle`, and other free models.

## Questions and choices

### Q1 - How is the OpenCode SDK run inside the backend?

| # | Option | Your choice |
|---|---|---|
| A | Embedded in-process with `@opencode/sdk` (`OpenCode.create()`) inside the NestJS process, no separate port or process (Recommended) | x |
| B | Backend manages a local `opencode serve` process and connects with `@opencode/client` | |
| C | Legacy `@opencode-ai/sdk` spawning `opencode serve` (V1) | |
| D | Not decided yet | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-24.

### Q2 - What model/provider configuration does the assistant use?

| # | Option | Your choice |
|---|---|---|
| A | Free default model `opencode/deepseek-v4.1-flash-free` from OpenCode Console, model/provider configurable via environment, no paid model as default (Recommended) | x |
| B | Pin `opencode/deepseek-v4.1-flash-free` as the only model in code | |
| C | Another free OpenCode model | |
| D | Not decided yet | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-24.

### Q3 - How do the assistant tools call the backend?

| # | Option | Your choice |
|---|---|---|
| A | In-process NestJS tool handlers calling the existing services directly with server-injected user context (Recommended) | x |
| B | Tools call the public REST API over HTTP with the user's session cookie | |
| C | Separate MCP server | |
| D | Not decided yet | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-24.

### Q4 - How is the write-action confirmation implemented?

| # | Option | Your choice |
|---|---|---|
| A | Server-side pending action in Postgres bound to the conversation; write tools only create the pending action; dedicated confirm/cancel endpoints execute through the existing services (Recommended) | x |
| B | Confirmation through conversation text parsed by the server | |
| C | Pending action kept client-side and posted to the API on confirm | |
| D | Not decided yet | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-24.

### Q5 - How is shared memory stored and used?

| # | Option | Your choice |
|---|---|---|
| A | Compact per-user memory summary in Postgres updated by the model after relevant turns, plus an explicit remember/forget tool, injected into the system prompt; viewable and clearable (Recommended) | x |
| B | Explicit remember-only key-value memory | |
| C | Keyword lookup across earlier chat messages | |
| D | Not decided yet | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-24.

### Q6 - How are assistant replies delivered to the UI?

| # | Option | Your choice |
|---|---|---|
| A | SSE streaming (`text/event-stream`) over the existing REST API and cookie auth (Recommended) | x |
| B | Plain request/response REST | |
| C | WebSocket gateway | |
| D | Not decided yet | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-24.

### Q7 - Where is the source of truth for conversations and messages?

| # | Option | Your choice |
|---|---|---|
| A | Postgres/TypeORM in the application database; each conversation linked to an OpenCode session that is rebuilt from stored history if lost (Recommended) | x |
| B | OpenCode session storage only | |
| C | Stateless prompt per turn with full history from Postgres, no stored OpenCode sessions | |
| D | Not decided yet | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-24.

### Q8 - How is the agent configured and limited?

| # | Option | Your choice |
|---|---|---|
| A | Dedicated locked-down `assistant` agent with all built-in tools disabled and only GeoWathiq tools enabled; system prompt defines scope, language, confirmation, and secrets rules (Recommended) | x |
| B | Default build agent with its built-in tools plus GeoWathiq tools | |
| C | Not decided yet | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-24.

### Q9 - How are the assistant tests written?

| # | Option | Your choice |
|---|---|---|
| A | Deterministic stub/fake model for automated tests plus an optional manual live smoke test (Recommended) | |
| B | Automated tests call the real free model (live model tests) | x |
| C | Not decided yet | |

**Outcome:** Option B chosen by the technical owner in writing on 2026-12-24.

## Assumed defaults confirmed in the summary

- Reuse the existing approved stack: TypeScript, NestJS, TypeORM, PostgreSQL/PostGIS, REST `/api/v1` + OpenAPI, cookie auth, React/Vite, TanStack Query, shadcn/ui, react-i18next. No new datastore and no embeddings/vector search.
- Assistant endpoints live under `/api/v1/assistant` with the existing session cookie auth and owner-scoped queries; the confirmation and memory actions are regular REST endpoints.
- OpenCode SDK packages are pinned to the current 2.6.x line at implementation time; OpenCode credentials and the model/provider ID come from backend environment/config and are not committed.
- Any new chat UI components follow the existing design system and are recorded in the design-system step if needed.

## Conflict found during database design (2026-12-24)

[PRD-057](../prds/PRD-057-ai-assistant-action-audit-logging.md) required agent write actions to be recorded in a business audit log, while [PRD-044](../prds/PRD-044-business-audit-and-technical-logging.md) decided there is no business audit trail or audit table in scope and required technical and security logs only. The technical owner was asked how to resolve the conflict and chose option B in writing: keep [PRD-044](../prds/PRD-044-business-audit-and-technical-logging.md) literally; record assistant write actions as structured entries in the existing technical/security logs, with no audit table; record the replacement rule as [PRD-058](../prds/PRD-058-ai-assistant-action-logging-in-technical-logs.md) and mark [PRD-057](../prds/PRD-057-ai-assistant-action-audit-logging.md) Superseded by [PRD-058](../prds/PRD-058-ai-assistant-action-logging-in-technical-logs.md).

| # | Option | Your choice |
|---|---|---|
| A | Assistant-only internal append-only audit table in Postgres, no UI (Recommended) | |
| B | Keep [PRD-044](../prds/PRD-044-business-audit-and-technical-logging.md) literally: structured entries in the existing technical/security logs, no audit table | x |
| C | Full business audit trail for all actions | |
| D | Not decided yet | |

## Database design questions (2026-12-24)

### Q10 - What is a new conversation's initial title before the user renames it?

| # | Option | Your choice |
|---|---|---|
| A | Default title derived from the first user message (trimmed, truncated to 100 characters), no extra model call (Recommended) | x |
| B | Fixed default placeholder such as New chat | |
| C | Model-generated short title | |
| D | Not decided yet | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-24 -> [DB-019](../DATABASE.md#db-019).

### Q11 - How are conversation messages and events stored?

| # | Option | Your choice |
|---|---|---|
| A | One append-only assistant_messages table with kind enum, content, metadata JSONB, pending_action_id, and bigint identity seq for ordering (Recommended) | x |
| B | Separate tables for text messages and action events | |
| C | Transcript JSONB array per conversation | |
| D | Not decided yet | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-24 -> [DB-020](../DATABASE.md#db-020).

### Q12 - How is shared per-user memory stored?

| # | Option | Your choice |
|---|---|---|
| A | One row per user with one human-readable text summary and timestamps; clearing deletes the row (Recommended) | x |
| B | Summary text plus structured JSONB entries | |
| C | Multiple memory rows per user | |
| D | Not decided yet | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-24 -> [DB-022](../DATABASE.md#db-022).

### Q13 - Confirm the database design summary (DB-019 to DB-023)?

**Outcome:** Option A (confirm and write SDD/DATABASE.md) chosen by the technical owner in writing on 2026-12-24; [DB-023](../DATABASE.md#db-023) records the already-chosen [PRD-058](../prds/PRD-058-ai-assistant-action-logging-in-technical-logs.md) technical/security-log-only decision.

## Design-system questions for the AI assistant (2026-12-24)

### Q14 - How is the chats page laid out on desktop?

| # | Option | Your choice |
|---|---|---|
| A | Two-pane conversation list + active thread, with a mobile Sheet (Recommended) | x |
| B | List page then separate thread page | |
| C | Thread + drawer list | |
| D | Not decided yet | |

**Outcome:** Option A chosen in writing -> [DS-047](../design-system/README.md#ds-047).

### Q15 - What is the message bubble style?

| # | Option | Your choice |
|---|---|---|
| A | Assistant surface card at inline-start + user color.primary.50 bubble at inline-end (Recommended) | x |
| B | Both flat bordered cards | |
| C | Full-width rows without bubbles | |
| D | Not decided yet | |

**Outcome:** Option A chosen in writing -> [DS-048](../design-system/README.md#ds-048).

### Q16 - How does the write-confirmation step appear?

| # | Option | Your choice |
|---|---|---|
| A | Inline durable confirmation card in the thread (Recommended) | x |
| B | Modal dialog on proposal | |
| C | Plain text with inline buttons | |
| D | Not decided yet | |

**Outcome:** Option A chosen in writing -> [DS-049](../design-system/README.md#ds-049).

### Q17 - Where are memory view and clear shown?

| # | Option | Your choice |
|---|---|---|
| A | Dialog opened from the chats page header Memory button (Recommended) | x |
| B | Collapsible panel in the list | |
| C | Separate memory page | |
| D | Not decided yet | |

**Outcome:** Option A chosen in writing -> [DS-051](../design-system/README.md#ds-051).

### Q18 - How are rename/delete actions shown on a conversation item?

| # | Option | Your choice |
|---|---|---|
| A | Visible inline icon actions (Recommended) | |
| B | Overflow menu per item | x |
| C | Show actions on hover/active | |
| D | Not decided yet | |

**Outcome:** Option B chosen in writing -> [DS-050](../design-system/README.md#ds-050).

### Q19 - How does a user reach the chats page?

| # | Option | Your choice |
|---|---|---|
| A | Sidebar item + /assistant (Recommended) | x |
| B | Topbar button only | |
| C | Floating assistant button | |
| D | Not decided yet | |

**Outcome:** Option A chosen in writing -> [DS-046](../design-system/README.md#ds-046).

### Q20 - Confirm the design-system summary (DS-046 to DS-054)?

**Outcome:** Option A (confirm and write the design-system files) chosen by the technical owner in writing on 2026-12-24; [DS-052](../design-system/README.md#ds-052), [DS-053](../design-system/README.md#ds-053), and [DS-054](../design-system/README.md#ds-054) are assumed defaults/derived rules confirmed in that summary.

## Architecture questions for the AI assistant (2026-12-24)

### Q21 - Which pending-action terminal status term is canonical?

| # | Option | Your choice |
|---|---|---|
| A | `executed` per [DB-021](../DATABASE.md#db-021) (Recommended) | x |
| B | `confirmed` per [TDR-028](../tdrs/TDR-028-assistant-server-side-pending-action-confirmation.md) (new database decision) | |
| C | Not decided yet | |

**Outcome:** Option A chosen in writing -> [ARCH-051](../ARCHITECTURE.md#arch-051); no schema change.

### Q22 - What API route shape does the assistant use?

| # | Option | Your choice |
|---|---|---|
| A | Nested resource routes under /api/v1/assistant (Recommended) | x |
| B | Flat action routes | |
| C | Not decided yet | |

**Outcome:** Option A chosen in writing -> [ARCH-053](../ARCHITECTURE.md#arch-053).

### Q23 - How is the active conversation represented in the URL?

| # | Option | Your choice |
|---|---|---|
| A | /assistant?chat=<id> (Recommended) | x |
| B | /assistant/:conversationId | |
| C | /assistant only | |
| D | Not decided yet | |

**Outcome:** Option A chosen in writing -> [ARCH-056](../ARCHITECTURE.md#arch-056).

### Q24 - What are the SSE event names?

| # | Option | Your choice |
|---|---|---|
| A | delta / proposal / result / error / done (Recommended) | x |
| B | text-delta / proposal / tool-result / error / done | |
| C | Not decided yet | |

**Outcome:** Option A chosen in writing -> [ARCH-054](../ARCHITECTURE.md#arch-054).

### Q25 - How is the backend assistant module structured?

| # | Option | Your choice |
|---|---|---|
| A | Single module with subfolders (Recommended) | x |
| B | Two modules: assistant + assistant-tools | |
| C | Not decided yet | |

**Outcome:** Option A chosen in writing -> [ARCH-046](../ARCHITECTURE.md#arch-046).

### Q26 - Where do live-model tests live?

| # | Option | Your choice |
|---|---|---|
| A | Separate backend/test/assistant-live with its own Jest config/script (Recommended) | x |
| B | Colocated live specs behind env flag | |
| C | Not decided yet | |

**Outcome:** Option A chosen in writing -> [ARCH-062](../ARCHITECTURE.md#arch-062).

### Q27 - Confirm the architecture summary (ARCH-045 to ARCH-062)?

**Outcome:** Option A (confirm and write SDD/ARCHITECTURE.md) chosen by the technical owner in writing on 2026-12-24; the assumed defaults listed in the summary were confirmed: agent definitions under modules/assistant/agent/, i18n strings in shared/i18n, no assistant seeds, duplicated SSE event constants documented in OpenAPI, and the standard error envelope for SSE error data.

### Q28 - Task planning follow-up: how should a new conversation be created from its first message? (asked 2026-12-24 during FEAT-005 task planning)

| # | Option | Your choice |
|---|---|---|
| A | `POST /api/v1/assistant/conversations` accepts the first user message, creates the conversation and first user message atomically (title derived per [DB-019](../DATABASE.md#db-019)), and returns SSE for the first turn; later messages use `POST /conversations/:id/messages` (Recommended) | x |
| B | `POST /conversations` creates an empty conversation with a temporary title and the first message updates it | |
| C | Client-generated UUID with create-on-first-send; remove `POST` create from [ARCH-053](../ARCHITECTURE.md#arch-053) | |
| D | Not decided yet | |

**Outcome:** Option A chosen in writing by the technical owner on 2026-12-24 during task planning -&gt; [ARCH-063](../ARCHITECTURE.md#arch-063).

### Q29 - Task planning follow-up: where should live-model Playwright flows live and how should they run? (asked 2026-12-24 during FEAT-005 task planning)

| # | Option | Your choice |
|---|---|---|
| A | Separate `e2e/assistant-live.spec.ts` with a dedicated `test:e2e:assistant:live` script excluded from default e2e; controlled UI mechanics stay in `e2e/assistant.spec.ts` (Recommended) | x |
| B | Add live flows to `e2e/assistant.spec.ts` in the default run | |
| C | Same file gated by an env flag/tag | |
| D | Not decided yet | |

**Outcome:** Option A chosen in writing by the technical owner on 2026-12-24 during task planning -&gt; [ARCH-064](../ARCHITECTURE.md#arch-064).
