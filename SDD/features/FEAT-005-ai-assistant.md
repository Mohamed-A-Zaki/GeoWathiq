# FEAT-005: AI assistant

- **Status:** Done
- **Date:** 2026-12-28
- **Epic:** None
- **Depends on:** [FEAT-001](FEAT-001-foundation-access.md), [FEAT-002](FEAT-002-asset-registry.md)
- **Issue:** [#167](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/167)

## Summary
Give each signed-in user an AI assistant that answers questions from GeoWathiq's data and performs asset and category tasks the user's role allows, acting through backend tools after explicit confirmation for write actions. Each user has a private chats page with full conversation history and a shared assistant memory that the user can view and clear.

## In scope
- A per-user chats page listing all of the user's own conversations, with rename and permanent delete.
- Asking the assistant questions about GeoWathiq data (assets, categories, indicators, map data) in Arabic or English, replying in the language of the user's message.
- Executing write actions available to the signed-in user's role (asset add/edit/status change/soft delete, category management for the System Admin) only after the user confirms a summary of the operation.
- Shared memory across all chats of the same user, viewable and clearable by that user, never shared between users.
- Recording agent write actions in the existing technical and security logs with the AI assistant source marker, as performed on behalf of the requesting user.
- Clear error behavior when the model is unavailable, its quota is exhausted, or an error occurs.
- Scope limited to GeoWathiq data and actions; out-of-scope questions receive a polite refusal.

## Out of scope
- Uploading or removing asset photos through the chat.
- General-purpose assistant answers outside GeoWathiq data and actions.
- Viewing another user's chats or memory, including by the System Admin.
- Implementation technology choices (OpenCode SDK, model selection, memory storage, API shape, streaming); these are decided in TDRs.

## Closure
2026-12-28 - The technical owner accepted the existing review under [TQ-034](../open-questions/TQ-034-assistant-closure.md). All 42 linked issues are closed. The [TASK-107](../tasks/TASK-107-assistant-pending-action-card-current-state.md) owner-isolation check passed. Remaining manual outcome and conflict scenarios were accepted without verification.
