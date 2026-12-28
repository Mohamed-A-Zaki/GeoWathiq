# PRD-070: Safe structured Markdown replies and Copy action

- **Status:** Approved
- **Date:** 2026-12-27
- **Feature:** [FEAT-010](../features/FEAT-010-assistant-workspace-and-structured-replies.md)
- **Related:** [PRD-046](PRD-046-security-requirements-baseline.md), [PRD-053](PRD-053-ai-assistant-per-user-chats-page.md), [PRD-055](PRD-055-ai-assistant-reply-language.md), [PRD-056](PRD-056-ai-assistant-error-and-unavailable-model.md)
- **Sources:** [Business owner answer Q8](../open-questions/ANSWERS-2026-12-27-ui-ux-enhancement.md)

## Context
Assistant replies are currently shown as plain preformatted text with clickable links only. Longer answers with lists, headings, or comparisons are harder to scan, and users cannot copy a reply in one action.

## Options offered and your choice
**Question (Q8):** How should AI assistant replies be formatted?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Safe Markdown replies (headings, lists, tables, bold, code) with model formatting guidance and a Copy action | ✅ | ✅ |
| B | Bold and simple lists only, without tables or headings | | |
| C | Structured cards for data results and plain text for other replies | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-27.

## Decision
Assistant replies are rendered as safe structured Markdown supporting headings, bulleted and numbered lists, tables, bold text, inline code and code blocks, and plain links. Raw HTML is never interpreted as markup, and no script, event handler, or embedded content from a reply is executed. Links remain limited to safe web addresses under the existing link behavior. User messages stay plain text. Replies and streaming text render progressively with the same safe rules, and the final rendered reply matches the completed streamed reply.

The assistant's model instructions require it to structure multi-part replies with appropriate Markdown such as short headings, lists, and tables when comparing data, while keeping the existing reply-language rule, data-only scope, write-confirmation rule, and refusal behavior in [PRD-051](PRD-051-ai-assistant-task-and-question-scope.md), [PRD-052](PRD-052-ai-assistant-write-confirmation.md), and [PRD-055](PRD-055-ai-assistant-reply-language.md) unchanged. Formatting never changes reply language, tool behavior, or permissions.

Every completed assistant reply offers a Copy action. Copy places the reply's text content into the clipboard without the speaker label, timestamp, avatar, or action labels, and shows visible success feedback after copying. If copying fails, the interface shows a failure message and does not claim success. Copy is keyboard accessible with a localized accessible label.

Rendered tables and code blocks fit the thread width on mobile without causing horizontal page scrolling, follow the page reading direction, and keep their content readable in Arabic and English. Headings inside a reply do not break the page's heading order, and tables retain table-header semantics for assistive technology.

## Consequences
- The assistant UI needs a safe Markdown renderer rather than the current plain-text-only component, and the backend model instructions need matching formatting guidance.
- Security rules in [PRD-046](PRD-046-security-requirements-baseline.md) continue to apply: untrusted model output is rendered as text and safe structure, never as executable markup.
- Copy works on completed replies; streaming replies become copyable when complete.
- No structured-card reply format, export, or new assistant capability is added.

## Acceptance criteria
- **Given** an assistant reply containing headings, bullet and numbered lists, a table, bold text, inline code, and a safe link, **When** it renders, **Then** each element is shown with its corresponding structure and the link remains restricted to safe web addresses.
- **Given** an assistant reply containing raw HTML or a script tag, **When** it renders, **Then** no raw HTML is interpreted and no script or event handler executes.
- **Given** a reply streaming in chunks, **When** new chunks arrive, **Then** partial content is rendered safely and the final view matches the completed reply.
- **Given** a completed assistant reply, **When** the user activates Copy, **Then** the reply text content is copied without speaker label or timestamp and success feedback appears.
- **Given** the clipboard action fails, **When** Copy is activated, **Then** a failure message appears and no success is claimed.
- **Given** an Arabic or English reply on a mobile viewport, **When** it contains a wide table or code block, **Then** the block remains usable inside the thread without horizontal scrolling of the page.
- **Given** a reply with headings, **When** assistive technology reads the page, **Then** the page heading order remains valid and reply tables expose header semantics.
- **Given** a mixed Arabic and English reply with links and tables, **When** it renders in either interface language, **Then** text direction and alignment remain readable without breaking the page layout.
