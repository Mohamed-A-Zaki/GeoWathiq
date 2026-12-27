# FEAT-010: AI assistant workspace and structured replies

- **Status:** Designing
- **Date:** 2026-12-27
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
