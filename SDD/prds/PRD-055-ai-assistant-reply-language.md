# PRD-055: AI assistant reply language

- **Status:** Approved
- **Date:** 2026-12-24
- **Baseline:** v2 (new addition)
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Related:** [PRD-004](PRD-004-arabic-first-language-and-switching.md)
- **Sources:** Written choice answers recorded in [ANSWERS-2026-12-24-ai-assistant.md](../open-questions/ANSWERS-2026-12-24-ai-assistant.md) (Q6 option A)

## Context
GeoWathiq is Arabic-first with an English interface option ([PRD-004](PRD-004-arabic-first-language-and-switching.md)). The assistant's replies could follow the interface language or the language the user writes in. The owner chose to reply in the language of the user's message.

## Options offered and your choice
**Question (2026-12-24, Q6):** In which language does the agent reply?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | The language of the user's message: Arabic for Arabic, English for English, regardless of the interface language | ✅ | ✅ |
| B | The current interface language (Arabic or English) always | | |
| C | Arabic always, even when the user writes in English | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-24.

## Decision
The assistant replies in the language of the user's latest message: Arabic when the user writes in Arabic, English when the user writes in English, regardless of the current interface language.

- If a message mixes languages or the language is unclear, the assistant follows the dominant language of that message.
- Messages the assistant shows during a write action (the operation summary and the result) use the same language as the conversation turn that triggered them.
- This rule applies to the assistant's replies only; the interface chrome, labels, and device/status values keep the existing localization rules of [PRD-004](PRD-004-arabic-first-language-and-switching.md).

## Consequences
- The assistant's prompt must carry the reply-language rule; the chosen interface locale does not force the reply language.
- Users can switch language mid-conversation and the next reply follows the new message's language.
- No change to the interface localization of the application.

## Acceptance criteria
- **Given** the interface is in Arabic, **When** the user sends a message in English, **Then** the assistant's reply is in English.
- **Given** the interface is in English, **When** the user sends a message in Arabic, **Then** the assistant's reply is in Arabic.
- **Given** a conversation where the user switches from Arabic to English, **When** the next reply is produced, **Then** it is in English.
- **Given** an operation summary or result message, **When** it is shown, **Then** it uses the language of the user message that triggered it.
