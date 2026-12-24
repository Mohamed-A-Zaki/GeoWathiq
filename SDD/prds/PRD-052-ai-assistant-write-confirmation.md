# PRD-052: AI assistant write-action confirmation

- **Status:** Approved
- **Date:** 2026-12-24
- **Baseline:** v2 (new addition)
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Related:** [PRD-050](PRD-050-ai-assistant-access-and-permissions.md), [PRD-051](PRD-051-ai-assistant-task-and-question-scope.md), [PRD-018](PRD-018-asset-soft-deletion.md), [PRD-019](PRD-019-asset-category-deletion-when-in-use.md)
- **Sources:** Written choice answers recorded in [ANSWERS-2026-12-24-ai-assistant.md](../open-questions/ANSWERS-2026-12-24-ai-assistant.md) (Q4 option A, and the confirmed assumptions)

## Context
The assistant can execute write actions on the database. Since a chat reply can be misread, the owner required an explicit confirmation step before any write action and chose that every add, edit, or delete is confirmed, not only deletes. The assistant also has to report back the outcome and respect the application's business rules.

## Options offered and your choice
**Question (2026-12-24, Q4):** What is required before the agent performs a write action on the data?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Before any add, edit, or delete the agent shows a summary of the operation and its data; the user confirms or cancels; after execution the agent reports the result | ✅ | ✅ |
| B | Confirmation is required for destructive actions (delete) only; add and edit run immediately | | |
| C | The agent executes any action immediately without a confirmation step | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-24.

**Question (2026-12-24, assumed default confirmed in the summary):** Do assistant actions follow the same application validation and business rules?

**Outcome:** Approved: assumed default, confirmed by the user in the summary.

## Decision
Before any write action (asset add, edit, status change, or soft delete; category add, edit, or delete), the assistant presents a summary of the operation and the data it will change, and asks for the user's explicit confirmation.

- No write is executed without the user's confirmation. Preparing the summary changes no data.
- The user can confirm or cancel. When the user cancels, nothing is changed and the assistant states that the operation was cancelled.
- A confirmation applies only to the exact summarized operation; if the user changes the request (different asset, values, or action) the assistant prepares a new summary and asks again.
- After execution, the assistant reports the actual result: the created/updated/deleted record identifier or outcome on success, or the failure reason when the application rejects the action.
- Executed actions obey the same validation and business rules as the existing screens ([PRD-018](PRD-018-asset-soft-deletion.md), [PRD-019](PRD-019-asset-category-deletion-when-in-use.md), and the asset/category field rules). A failed validation changes nothing and the assistant reports the error.
- If the model is unavailable or an error occurs before confirmation, no action is executed (see [PRD-056](PRD-056-ai-assistant-error-and-unavailable-model.md)).

## Consequences
- Every assistant write action is a two-step flow: a proposal summary, then the user's confirmation, then execution and a result message.
- The chat stores the proposal and the user's confirmation or cancellation with the conversation history.
- The same business rules and error messages of the application are reused by the assistant tools.
- Confirmation state must be bound to the pending proposed operation so an unrelated later message cannot confirm a different action.

## Acceptance criteria
- **Given** a System Admin asking the assistant to add, edit, change status of, or soft-delete an asset or to change a category, **When** the assistant responds, **Then** it shows a summary of the operation and its data and asks for confirmation, and the data is unchanged at that point.
- **Given** a pending summary, **When** the user confirms it, **Then** the operation is executed through the backend under the existing business rules and the assistant reports the actual result and identifier.
- **Given** a pending summary, **When** the user cancels it, **Then** no data changes and the assistant states the operation was cancelled.
- **Given** a pending summary, **When** the user's next message requests a different action, asset, or values, **Then** the original summary is not executed and a new summary is presented and confirmed.
- **Given** an operation the rules reject (for example deleting a category in use, or invalid required data), **When** the user confirms, **Then** no data changes, the failure is reported, and the existing rule is not bypassed.
