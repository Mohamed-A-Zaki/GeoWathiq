# Owner answer - AI assistant feature (AI agent) - 2026-12-24

- **Status:** Recorded
- **Date:** 2026-12-24
- **Answered by:** Technical owner (project owner in the OpenCode session)
- **Channel:** Chat request in Egyptian Arabic, followed by written choice answers in structured choice prompts in the OpenCode session
- **Related:** [FEAT-005](../features/FEAT-005-ai-assistant.md), [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md) to [PRD-058](../prds/PRD-058-ai-assistant-action-logging-in-technical-logs.md), [PRDs index](../prds/README.md), [AI assistant TDR/DB answers](ANSWERS-2026-12-24-ai-assistant-tdrs.md)
- **Baseline:** v2 (new addition after the v2 baseline release)

> A recommendation is not a decision. The answers below are the owner's written choices for the new AI assistant feature and are recorded as [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md) to [PRD-058](../prds/PRD-058-ai-assistant-action-logging-in-technical-logs.md) ([PRD-057](../prds/PRD-057-ai-assistant-action-audit-logging.md) was superseded by [PRD-058](../prds/PRD-058-ai-assistant-action-logging-in-technical-logs.md) in writing on 2026-12-24). Technical choices named by the owner (OpenCode SDK, a free model, memory storage, API shape) are recorded as "Out of scope / for later ADRs" in the [PRDs index](../prds/README.md) and were decided in the TDR step ([TDR answers](ANSWERS-2026-12-24-ai-assistant-tdrs.md)).

## Request

The owner asked to add a new feature: an AI agent. A signed-in user opens the assistant, asks a question or asks it to perform a task according to the user's role, and the agent replies or executes the task. The agent works on the data stored in the database; it does not touch the database directly but acts through tools/functions that call the backend. The owner named the OpenCode SDK with a free model and asked for memory and a per-user page listing all of the user's chats, with both frontend and backend work.

## Questions

1. Feature map shape: should the AI agent be its own feature, or part of an existing feature?
2. Which roles may use the AI agent?
3. What kind of tasks may the agent perform on the data?
4. What is required before the agent performs a write action on the data?
5. How does the agent's memory work?
6. In which language does the agent reply?
7. What control does a user have over their chats on the chats page?
8. What happens when the free model is unavailable, its quota is exhausted, or an error occurs?
9. Are agent actions that modify data recorded in the business audit log?
10. In which scope of questions does the agent operate?
11. Since memory is shared across a user's chats, can the user view and clear what the agent remembers?
12. Are there other features not in the feature map yet?

## Options offered and your choice

### Q1 - Feature map shape

| # | Option | Your choice |
|---|---|---|
| A | New independent feature "AI assistant" (`FEAT-005`) depending on [FEAT-001](../features/FEAT-001-foundation-access.md) and [FEAT-002](../features/FEAT-002-asset-registry.md), with all its PRDs new (Recommended) | x |
| B | Part of [FEAT-001](../features/FEAT-001-foundation-access.md) instead of an independent feature | |
| C | Not decided yet | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-24.

### Q2 - Roles that may use the AI agent

| # | Option | Your choice |
|---|---|---|
| A | Both roles (System Admin and Viewer) within their own permissions; the Viewer can ask and read only (Recommended) | x |
| B | System Admin only; the Viewer has no access to the agent | |
| C | Both roles with the same abilities, including write actions for the Viewer | |
| D | Not decided yet | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-24.

### Q3 - Kind of tasks the agent performs on the data

| # | Option | Your choice |
|---|---|---|
| A | Read and answer from the data (assets, categories, indicators, map data) plus write actions available to the user's role (add/edit/change status/soft-delete an asset, category management for the System Admin) (Recommended) | x |
| B | Read and answer only; no modification | |
| C | Read plus write for the System Admin only; the Viewer reads only | |
| D | Not decided yet | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-24.

### Q4 - Confirmation before a write action

| # | Option | Your choice |
|---|---|---|
| A | Before any add, edit, or delete the agent shows a summary of the operation and its data; the user confirms or cancels; after execution the agent reports the result (Recommended) | x |
| B | Confirmation is required for destructive actions (delete) only; add and edit run immediately | |
| C | The agent executes any action immediately without a confirmation step | |
| D | Not decided yet | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-24.

### Q5 - Memory behavior

| # | Option | Your choice |
|---|---|---|
| A | Each chat keeps its own context; a new chat starts without knowledge of another chat (Recommended) | |
| B | Shared memory across all chats of the same user; the agent recalls information from earlier chats in any new chat | x |
| C | Independent chats plus selected items stored at user level and used in all chats | |
| D | Not decided yet | |

**Outcome:** Option B chosen by the technical owner in writing on 2026-12-24.

### Q6 - Agent reply language

| # | Option | Your choice |
|---|---|---|
| A | The language of the user's message: Arabic for Arabic, English for English, regardless of the interface language (Recommended) | x |
| B | The current interface language (Arabic or English) always | |
| C | Arabic always, even when the user writes in English | |
| D | Not decided yet | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-24.

### Q7 - Control over the user's chats

| # | Option | Your choice |
|---|---|---|
| A | The user can rename or permanently delete any of their own chats from the chats list; no access to another user's chats (Recommended) | x |
| B | Delete only; no rename | |
| C | No user control; chats are recorded automatically | |
| D | Not decided yet | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-24.

### Q8 - Model unavailable, quota exhausted, or error

| # | Option | Your choice |
|---|---|---|
| A | A clear error message, the user's message stays in the chat, and no action is executed (Recommended) | x |
| B | Automatic retry a fixed number of times, then show the error | |
| C | Ignore the error and continue with a fixed fallback reply without the model | |
| D | Not decided yet | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-24.

### Q9 - Audit logging of agent actions

| # | Option | Your choice |
|---|---|---|
| A | Every agent write action is recorded in the business audit log like user actions, marked as performed through the AI assistant on behalf of the requesting user (Recommended) | x |
| B | Agent actions are not recorded in the audit log | |
| C | Recorded in a separate agent-action log | |
| D | Not decided yet | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-24.

### Q10 - Scope of questions

| # | Option | Your choice |
|---|---|---|
| A | Questions related to GeoWathiq data and application actions only; an out-of-scope question gets a polite refusal directing the user to ask about assets, categories, or indicators (Recommended) | x |
| B | Any general question plus GeoWathiq data | |
| C | Not decided yet | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-24.

### Q11 - User visibility and clearing of shared memory

| # | Option | Your choice |
|---|---|---|
| A | The chats page has a control to clear the shared memory, and the user can view a summary of what the agent remembers (Recommended) | x |
| B | The user can clear the memory only, without viewing its content | |
| C | Memory is automatic with no user control | |
| D | Not decided yet | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-24.

### Q12 - Other features not in the map

| # | Option | Your choice |
|---|---|---|
| A | No other features for now; continue with the AI assistant only (Recommended) | x |
| B | Yes, the owner will name additional features for the map | |
| C | Not decided yet | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-24.

## Assumed defaults confirmed in the summary

The owner confirmed the following defaults in the Phase 3 summary before the PRDs were written:

- The agent follows the same application validation and business rules as the existing screens (same error behavior, soft delete, category-in-use protection, and so on) and never bypasses them.
- Uploading asset photos through the chat is out of scope for this feature; the photo stays optional and is added from the asset screens.
- The agent never exposes sensitive data such as password hashes or user session data.
- The technical choices named by the owner (OpenCode SDK, free model, memory storage, API shape/streaming) are deferred to the TDR step.
