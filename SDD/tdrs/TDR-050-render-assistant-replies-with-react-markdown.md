# TDR-050: Render assistant replies with react-markdown and remark-gfm without raw HTML

- **Status:** Approved
- **Date:** 2026-12-27
- **Related:** [PRD-070](../prds/PRD-070-assistant-safe-markdown-replies-and-copy.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [PRD-051](../prds/PRD-051-ai-assistant-task-and-question-scope.md), [PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md), [PRD-053](../prds/PRD-053-ai-assistant-per-user-chats-page.md), [PRD-055](../prds/PRD-055-ai-assistant-reply-language.md), [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [TDR-019](TDR-019-i18n-react-i18next.md), [TDR-031](TDR-031-assistant-sse-streaming-api.md), [TDR-040](TDR-040-assistant-groq-direct-openai-compatible-runtime.md), [TDR-042](TDR-042-assistant-backend-owned-locked-down-agent-groq.md), [TDR-045](TDR-045-no-automated-testing-policy.md), [DS-067](../design-system/README.md#ds-067)
- **Sources:** Technical owner's written answer TQ-025 on 2026-12-27 in [ANSWERS-2026-12-27-epic-002-engineering-tdrs.md](../open-questions/ANSWERS-2026-12-27-epic-002-engineering-tdrs.md)

## Context
[PRD-070](../prds/PRD-070-assistant-safe-markdown-replies-and-copy.md) requires assistant replies to render as safe structured Markdown: headings, bulleted and numbered lists, tables, bold, inline code and code blocks, and safe links; raw HTML is never interpreted as markup; no script, event handler, or embedded content executes; links remain limited to safe web addresses under existing link behavior; streaming replies render progressively with the same safe rules and match the final reply; tables/code blocks fit mobile without page horizontal scrolling; heading order and table-header semantics are preserved; and every completed reply has a Copy action with success/failure feedback. The existing `MessageText` component renders plain text plus http/https links only, and the frontend currently has no Markdown rendering dependency. The open decision is the safe Markdown library/approach and sanitization strategy.

## Options offered and your choice
**Question (TQ-025, 2026-12-27):** How should assistant replies render as safe Markdown without executing HTML or scripts?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Use `react-markdown` 10.1 + `remark-gfm` 4.0 with raw HTML disabled and http/https-only links | ✅ | ✅ |
| B | Use `marked` + `DOMPurify` | | |
| C | Build an in-house minimal Markdown renderer | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner on 2026-12-27 (question panel; see [answers record](../open-questions/ANSWERS-2026-12-27-epic-002-engineering-tdrs.md)).

## Decision
Approved: render assistant replies with `react-markdown` (`10.1.x`) and `remark-gfm` (`4.0.x`) added as frontend runtime dependencies and pinned in the lockfile when implemented; do not add `rehype-raw` or any raw-HTML injection path.

- **Safe rendering:** keep react-markdown's default safe handling so raw HTML in a reply is never interpreted as markup (it stays literal text or is omitted as plain text, never injected as DOM); do not use `dangerouslySetInnerHTML`. Map Markdown outputs to React components styled with approved design-system tokens/components ([DS-067](../design-system/README.md#ds-067), [TDR-003](TDR-003-tailwind-v4.md)): headings, paragraphs, lists, blockquotes if produced, tables with semantic `<table>/<thead>/<th>` header semantics, bold, inline code, and `<pre>` code blocks. Tables and code blocks get their own internal horizontal-scroll container so they fit the thread on mobile without horizontal page scrolling.
- **Safe links only:** restrict links to `http:` and `https:` web addresses; reject/neutralize other schemes such as `javascript:`, `data:`, or `vbscript:`. Safe links open in a new tab with `target="_blank"` and `rel="noopener noreferrer nofollow"`, matching the existing link behavior in `MessageText`.
- **Heading order:** map reply Markdown headings to semantic levels below the page's main heading (for example reply `#`/`##` render as `h2`, deeper levels shift accordingly but never emit a second `h1`), so reply headings do not break the page heading hierarchy.
- **Streaming and final rendering:** use the same `MarkdownReply` renderer for accumulated streaming text and for completed messages, updating as chunks arrive; no unsafe plain-text fallback that changes parsing/safety rules. User messages stay plain text via the existing component. Incomplete Markdown during a stream must render safely (no partial HTML injection, no crash); the final rendered reply matches the completed stored reply.
- **Copy action:** completed replies show a localized, keyboard-accessible Copy button that copies the stored reply text content (the assistant message Markdown source) via the Clipboard API, excluding speaker label, timestamp, avatar, and action labels; show visible success feedback on success and an explicit failure message on rejection/unsupported clipboard, never claiming success on failure. Copy is unavailable while a reply is still streaming.
- **Model guidance:** update the backend-owned assistant agent instructions ([TDR-042](TDR-042-assistant-backend-owned-locked-down-agent-groq.md)) to tell the model to structure multi-part replies with headings/lists/tables and preserve the existing reply-language, data-only scope, write-confirmation, and refusal rules ([PRD-051](../prds/PRD-051-ai-assistant-task-and-question-scope.md), [PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md), [PRD-055](../prds/PRD-055-ai-assistant-reply-language.md)). No new assistant endpoint or transport change ([TDR-031](TDR-031-assistant-sse-streaming-api.md)).
- **Security verification:** due to [TDR-045](TDR-045-no-automated-testing-policy.md), no automated security tests are created; verify manually with raw HTML/script/event-handler and malicious-link payloads in the running app and record observations in task records.

## Options considered
### Option A: Use `react-markdown` 10.1 + `remark-gfm` 4.0 with raw HTML disabled and http/https-only links (chosen)
- Pros: renders Markdown directly to React elements without injecting an HTML string; safe by default against raw HTML/script injection when `rehype-raw` is not used; GFM supports tables and standard structured replies; component mapping fits tokens and heading/table accessibility easily; works progressively for streaming text.
- Cons: adds two frontend dependencies and bundle size; GFM/React-Markdown behavior for malformed or partial streaming Markdown must be checked manually; custom link URL filtering/heading-level mapping must be implemented; Markdown source copy may include Markdown syntax rather than plain formatted text (chosen as the reply's text content).

### Option B: Use `marked` + `DOMPurify`
- Pros: familiar Markdown-to-HTML pipeline; DOMPurify is a mature sanitizer; flexible HTML output.
- Cons: requires `dangerouslySetInnerHTML`/HTML string injection and precise sanitizer configuration; a sanitizer allowlist mistake or future config change can reintroduce XSS; mapping tokens and heading levels becomes HTML string manipulation; relies on browser DOM/JSDOM for sanitization during streaming.
- Why not: react-markdown avoids HTML-string injection altogether, which better satisfies the untrusted-model-output security requirement in [PRD-046](../prds/PRD-046-security-requirements-baseline.md) and [PRD-070](../prds/PRD-070-assistant-safe-markdown-replies-and-copy.md), without an extra sanitizer configuration surface.

### Option C: Build an in-house minimal Markdown renderer
- Pros: no new dependency; full control over React output and bundle size; can extend the existing `MessageText` URL logic.
- Cons: must implement and maintain parsing for headings, nested lists, GFM tables, inline code, fenced code blocks, emphasis, links, escaping, edge cases, and streaming partial input; higher risk of rendering bugs or security gaps than a focused library; longer implementation and manual verification effort.
- Why not: re-creating a safe Markdown parser is risky and costly compared with two well-scoped dependencies.

### Option D: Not decided yet
- Not chosen: leaving the safe Markdown approach open would block the assistant reply rendering, streaming, and Copy tasks.

## Consequences
- Positive: structured, readable assistant replies with tables, lists, headings, code, bold, and safe links rendered as React nodes; raw HTML and scripts are not executable; same renderer covers streaming and final state; Copy is accessible and localized; no new backend API or SSE change.
- Negative / trade-offs we accept: two new frontend runtime dependencies and slightly larger assistant bundle; Markdown source copying preserves Markdown syntax; manual verification replaces automated XSS tests under [TDR-045](TDR-045-no-automated-testing-policy.md); complex Markdown edge cases depend on library behavior.
- Follow-ups: frontend `MarkdownReply` component replacing plain-text rendering for assistant replies (keeping user messages plain), shared Copy button with clipboard success/failure feedback, i18n strings in both locales, and backend agent-instruction update for Markdown formatting guidance; no schema or API changes.

## Verification
Per [TDR-045](TDR-045-no-automated-testing-policy.md), no automated tests, test files, test fixtures, or test tooling are created; verification uses builds, type checks, lint, format, and concise manual/runtime checks recorded in the task Implementation records:
- Frontend build, type check, lint, and format checks pass; `react-markdown` and `remark-gfm` are the only new frontend dependencies and are pinned in the lockfile; no `rehype-raw` or `dangerouslySetInnerHTML` is added for replies.
- Manual security checks in the running app with a test reply containing raw `<script>`, `<img onerror>`, event-handler attributes, and `javascript:`/`data:` links: no markup executes, no script runs, links are not activated as unsafe schemes, and raw tags remain literal/plain text.
- Manual rendering checks in Arabic RTL and English LTR: headings, ordered/unordered lists, tables, bold, inline code, fenced code blocks, and http/https links render with tokenized styles; reply headings do not introduce a second `h1`; tables expose header semantics; wide tables/code scroll inside the thread on mobile without page horizontal scrolling.
- Manual streaming checks: chunks render progressively and safely; the final rendered reply matches the completed reply; user messages remain plain text.
- Manual Copy checks: button is keyboard accessible with localized label; completed reply copies the reply text without speaker label/timestamp; success feedback appears; denying clipboard access shows a failure message and no success claim; Copy is unavailable during streaming.
- Manual assistant runtime check confirms model formatting guidance changes did not alter reply language, tool behavior, write-confirmation flow, or permissions; no automated live-model tests are created.

## Revisit when
The assistant needs Markdown extensions beyond GFM (for example math, diagrams, embedded widgets) or approved raw HTML, a security review requires a different sanitizer/renderer, or `react-markdown`/`remark-gfm` stops supporting the project's React/browser baseline.

## v1 traceability
New v2 TDR ([FEAT-010](../features/FEAT-010-assistant-workspace-and-structured-replies.md); [PRD-070](../prds/PRD-070-assistant-safe-markdown-replies-and-copy.md)).
