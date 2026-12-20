# TDR-019: Internationalization with react-i18next (Arabic-first, RTL/LTR)

- **Status:** Approved
- **Date:** 2026-12-16
- **Related:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-042](../prds/PRD-042-date-display-and-timezone.md), [PRD-005](../prds/PRD-005-responsive-web-access.md)

## Context
Arabic is the default interface language and English is supported with a saved switch; layout must switch between RTL and LTR using logical properties. Dates are displayed in Gregorian DD/MM/YYYY in the Riyadh timezone regardless of language. The v1 frontend already uses react-i18next.

## Options offered and your choice

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Keep react-i18next with `ar` default and `en`, persisted preference, document lang/dir switching, and shared date/format utilities | ✅ | ✅ |
| B | Implement a custom translation store |  | |
| C | English-only interface |  | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner on 2026-12-16 (written direction in the OpenCode session; see [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md)).

## Decision
Approved: Keep react-i18next with Arabic (`ar`) as default and English (`en`) as the second locale. The selected language is persisted; `<html lang>` and `<html dir>` are set (`rtl` for Arabic, `ltr` for English), and layouts use logical properties with no hard-coded `dir="ltr"` on text/data/map content. All user-facing labels, errors, empty states, and validation messages exist in both locales. Dates render Gregorian DD/MM/YYYY in Asia/Riyadh (UTC+3) using shared formatters; Western digits are used for asset numbers and data; API timestamps remain UTC ISO values.

## Options considered
### Option A: Keep react-i18next with `ar` default and `en`, persisted preference, document lang/dir switching, and shared date/format utilities (recommended)
- Pros: Reuses v1 localization and RTL work; mature interpolation/plural support; consistent bilingual behavior.
- Cons: Requires discipline to keep both locale files complete.
### Option B: Implement a custom translation store
- Pros: No library.
- Cons: Reimplements interpolation, persistence, and plural handling; risk of missing translation paths.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option C: English-only interface
- Pros: Less translation work.
- Cons: Violates the approved bilingual Arabic-first requirement.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option D: Not decided yet
- Not chosen: leaving the decision open would block any task relying on this TDR.

## Consequences
Positive: consistent Arabic-first UX. Negative: every new string/error must be added in both locales. Follow-ups: [TASK-003](../tasks/TASK-003-frontend-platform-foundation.md)/006 tests for language persistence, RTL, and date formats.

## Verification
Fresh sign-in shows Arabic RTL; switching to English changes direction and persists across reload; labels and errors switch; dates display DD/MM/YYYY in Riyadh timezone in both locales.

## Revisit when
Revisit if additional languages or localized numerals/Hijri dates are requested.

## v1 traceability
v1 TDR-019; Reuse and add explicit date/timezone formatting rule.
