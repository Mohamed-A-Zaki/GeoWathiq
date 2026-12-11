# TDR-019: Internationalization with react-i18next (Arabic-first, RTL/LTR)

- **Status:** Approved
- **Date:** 2026-12-11
- **Related:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md)

## Context
The interface is Arabic-first with English switching, RTL/LTR direction, and a saved language preference ([PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md)). The frontend is React ([TDR-002](TDR-002-react-vite-spa.md)).

## Options offered and your choice
Assumed default, confirmed by the user in the summary.

## Decision
The frontend uses react-i18next (i18next) for translations and locale switching. Arabic (`ar`) is the default locale; English (`en`) is supported. The document direction (`dir`) and language (`lang`) follow the active locale (RTL for Arabic, LTR for English), and the preference is persisted locally.

## Options considered
### Option A: react-i18next (chosen)
- Pros: mature, widely used in React, supports namespaces, interpolation, and runtime switching.
- Cons: adds a dependency and translation-key discipline.
### Option B: Custom translation maps
- Pros: no dependency.
- Cons: reimplements pluralization/formatting/switching poorly.
- Why not: unnecessary reinvention.
### Option C: FormatJS / react-intl
- Pros: strong ICU message support.
- Cons: heavier for this app's simple string needs.
- Why not: i18next is a simpler fit.

## Consequences
- Positive: consistent Arabic/English switching and RTL handling.
- Negative / trade-offs we accept: translation keys must be maintained for both languages.
- Follow-ups: font and direction rules live in the design system; preference persistence in the frontend.

## Verification
Switching language updates visible text and flips `dir` between `rtl` and `ltr`; the choice persists after reload ([PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md)).

## Revisit when
Message complexity requires ICU features not comfortably handled by i18next.
