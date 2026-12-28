# FEAT-010: AI assistant workspace and structured replies

- **Status:** Done
- **Date:** 2026-12-28
- **Epic:** [EPIC-002](../epics/EPIC-002-ui-ux-enhancement.md)
- **Depends on:** [FEAT-001](FEAT-001-foundation-access.md), [FEAT-005](FEAT-005-ai-assistant.md)
- **Issue:** [#227](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/227)

## Summary
Help users read and work with AI assistant conversations more comfortably. The conversation list can collapse to give the thread more width, and assistant replies render as safe structured Markdown with a Copy action instead of plain preformatted text.

## In scope
- Collapsible desktop conversation list with remembered state; wider thread while keeping the workspace filling the available height.
- Safe Markdown rendering for headings, lists, tables, bold, code, and links; model formatting guidance.
- Copy action for assistant replies with success and failure feedback.
- Existing compact-width conversation sheet, streaming, errors, pending-action cards, memory, and privacy rules preserved.

## Out of scope
- Changing assistant permissions, tool allowlist, data scope, write confirmation, reply-language rules, memory behavior, or audit logging ([FEAT-005](FEAT-005-ai-assistant.md)).
- Raw HTML rendering, embedded scripts, or unsanitized model content.
- Structured data cards as a separate reply format; the approved direction is safe Markdown.
- Adding a stop-generation control or other composer behavior changes.

## Integrated review
[TQ-032](../open-questions/TQ-032-assistant-review.md) releases implementation after the prerequisite fix. The combined review was accepted with the gaps recorded below.

2026-12-28 - T3 preview, English demo administrator. Collapsing preserved an unsent draft, focused Expand conversations and increased composer width from 630 to 866px. Restoring the list returned width to 630px. At 980px Chats opened a separate sheet. Two persisted assistant replies exposed named Copy buttons after the accessible label correction.
Unverified at closure: clipboard content and denial, streaming and hostile markup, supported browsers and performance, and the remaining [TASK-107](../tasks/TASK-107-assistant-pending-action-card-current-state.md) outcome, expiry and conflict review. No live turn or write confirmation was sent.

2026-12-28 - T3 preview retained the collapsed desktop rail on reload. At 1280 x 480 in Arabic the composer stayed at y=356 with height 44 before and after expanding. Width changed from 856 to 620 pixels. In the saved demo chat the Arabic Copy control displayed and announced success on click and again on Enter after resetting. Clipboard contents were not inspected. Desktop list and language preferences restored. The demo administrator opened an owned transcript. With a separate viewer session the same messages endpoint returned HTTP 404 CONVERSATION_NOT_FOUND, without message data. No pending action was executed.

## Closure
2026-12-28 - [TQ-033](../open-questions/TQ-033-assistant-epic-closure.md) accepts closure with recorded verification gaps.
