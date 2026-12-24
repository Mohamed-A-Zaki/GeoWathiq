# PRD-051: AI assistant task scope and data-only questions

- **Status:** Approved
- **Date:** 2026-12-24
- **Baseline:** v2 (new addition)
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Related:** [PRD-050](PRD-050-ai-assistant-access-and-permissions.md), [PRD-052](PRD-052-ai-assistant-write-confirmation.md), [PRD-013](PRD-013-asset-core-data-fields.md), [PRD-014](PRD-014-asset-statuses.md), [PRD-015](PRD-015-asset-category-management.md), [PRD-018](PRD-018-asset-soft-deletion.md), [PRD-029](PRD-029-dashboard-indicators.md)
- **Sources:** Written choice answers recorded in [ANSWERS-2026-12-24-ai-assistant.md](../open-questions/ANSWERS-2026-12-24-ai-assistant.md) (Q3 option A, Q10 option A, and the confirmed assumptions)

## Context
The owner described the assistant as a user asking a question or asking it to perform a task based on data stored in the database, with the assistant replying or executing through backend tools. Two scope points had to be settled: how far its actions go and whether it also answers general (non-GeoWathiq) questions. The owner chose reading plus role-permitted write actions, and limited questions to GeoWathiq data and actions.

## Options offered and your choice
**Question (2026-12-24, Q3):** What kind of tasks may the agent perform on the data?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Read and answer from the data (assets, categories, indicators, map data) plus write actions available to the user's role (add/edit/change status/soft-delete an asset, category management for the System Admin) | ✅ | ✅ |
| B | Read and answer only; no modification | | |
| C | Read plus write for the System Admin only; the Viewer reads only | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-24.

**Question (2026-12-24, Q10):** In which scope of questions does the agent operate?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Questions related to GeoWathiq data and application actions only; an out-of-scope question gets a polite refusal directing the user to ask about assets, categories, or indicators | ✅ | ✅ |
| B | Any general question plus GeoWathiq data | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-24.

**Question (2026-12-24, assumed default confirmed in the summary):** Can the assistant upload or remove asset photos through the chat?

**Outcome:** Approved: assumed default, confirmed by the user in the summary (photo upload through chat is out of scope).

## Decision
The assistant answers questions about GeoWathiq data and performs tasks on that data through backend tools only, within the signed-in user's permissions ([PRD-050](PRD-050-ai-assistant-access-and-permissions.md)).

- **Read and answer:** the assistant answers questions about non-deleted assets, categories, statuses, dashboard indicators, and map/location data, using the same rules and definitions as the application ([PRD-013](PRD-013-asset-core-data-fields.md), [PRD-014](PRD-014-asset-statuses.md), [PRD-015](PRD-015-asset-category-management.md), [PRD-018](PRD-018-asset-soft-deletion.md), [PRD-029](PRD-029-dashboard-indicators.md)). It never presents soft-deleted assets as active data.
- **Write actions:** for a System Admin, the assistant prepares and (after confirmation per [PRD-052](PRD-052-ai-assistant-write-confirmation.md)) executes asset add, edit, status change, and soft delete, and category add, edit, and delete, under the same rules as the application. For a Viewer, write actions are refused per [PRD-050](PRD-050-ai-assistant-access-and-permissions.md).
- **Out-of-scope questions:** when the user asks something unrelated to GeoWathiq data or application actions, the assistant politely declines and directs the user to ask about assets, categories, or indicators. It does not answer general-purpose questions.
- **Photo upload/removal through chat is out of scope:** creating or editing an asset through the assistant does not attach or remove photos; the photo stays optional and is managed from the asset screens.

## Consequences
- The assistant covers the full read surface of the data plus the System Admin's asset and category write actions.
- The assistant needs backend tools for the existing asset, category, indicator, and map queries and commands; those tools follow [PRD-050](PRD-050-ai-assistant-access-and-permissions.md).
- General-purpose chat is not provided; the assistant's prompt/scope must keep it on GeoWathiq data and actions.
- Photo upload through chat is excluded from this feature.

## Acceptance criteria
- **Given** a signed-in user, **When** they ask about assets, categories, indicators, or an asset's location, **Then** the assistant replies using the non-deleted data visible to that user, consistent with the application's definitions.
- **Given** a System Admin, **When** they ask the assistant to add, edit, change status of, or soft-delete an asset or to manage a category, **Then** the assistant prepares the action and follows [PRD-052](PRD-052-ai-assistant-write-confirmation.md) before any data change.
- **Given** a Viewer, **When** they ask for any write action, **Then** the assistant refuses without changing data.
- **Given** a question unrelated to GeoWathiq data or actions (for example general trivia), **When** it is asked, **Then** the assistant politely declines, does not answer the general question, and directs the user to ask about assets, categories, or indicators.
- **Given** a request to attach or remove an asset photo through the chat, **When** it is asked, **Then** the assistant explains that photos are managed from the asset screens and does not change the photo.
- **Given** a soft-deleted asset, **When** the user asks about it, **Then** the assistant does not present it as active data.
