# PRD-056: AI assistant error and unavailable-model behavior

- **Status:** Approved
- **Date:** 2026-12-24
- **Baseline:** v2 (new addition)
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Related:** [PRD-052](PRD-052-ai-assistant-write-confirmation.md), [PRD-053](PRD-053-ai-assistant-per-user-chats-page.md)
- **Sources:** Written choice answers recorded in [ANSWERS-2026-12-24-ai-assistant.md](../open-questions/ANSWERS-2026-12-24-ai-assistant.md) (Q8 option A)

## Context
The assistant depends on a free model that can be unavailable, reach its quota, or fail, and the backend tools can also fail. The owner chose clear error behavior with no silent execution.

## Options offered and your choice
**Question (2026-12-24, Q8):** What happens when the free model is unavailable, its quota is exhausted, or an error occurs?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | A clear error message, the user's message stays in the chat, and no action is executed | ✅ | ✅ |
| B | Automatic retry a fixed number of times, then show the error | | |
| C | Ignore the error and continue with a fixed fallback reply without the model | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-24.

## Decision
When the assistant cannot produce a reply because the model is unavailable, its quota is exhausted, or another error occurs:

- The user's message is kept in the conversation and remains visible in the chat history.
- The assistant shows a clear, localized error message stating that the assistant is currently unavailable or that an error occurred, and that no action was executed.
- No write action is executed as a result of the failed turn; if a write action was pending confirmation, the failure does not confirm or execute it and the user can retry later.
- The system does not silently substitute a fixed reply from without the model, and does not retry the failed model call automatically without the user's own new attempt.
- The user can send their message again (or retry) manually; a successful retry is added to the same conversation.
- If a backend tool fails after confirmation (for example a validation or permission error), the assistant reports the failure reason and no partial change is presented as success.

## Consequences
- The chat stores the user's message even when the reply fails, and the error state is part of the conversation turn.
- The interface needs an error state inside the conversation and a manual retry path.
- Pending write confirmations remain unexecuted after a failure and cannot be triggered by an unrelated later message.
- Infrastructure-level retry policy, quota handling, and monitoring are implementation/operations choices decided in TDRs.

## Acceptance criteria
- **Given** the model is unavailable or its quota is exhausted, **When** the user sends a message, **Then** the message stays visible in the conversation, a clear localized error message is shown, and no data is changed.
- **Given** a failed turn, **When** it completes, **Then** the system has not produced a fixed fallback reply and has not automatically retried the model call.
- **Given** a pending write-action confirmation and the model fails, **When** the failure occurs, **Then** the action is not executed and an unrelated later message does not confirm it.
- **Given** a failed turn, **When** the user manually resends the message and the model is available again, **Then** the reply is produced and added to the same conversation.
- **Given** a confirmed write action whose backend tool fails validation, **When** the failure is reported, **Then** the failure reason is shown and no data is changed.
