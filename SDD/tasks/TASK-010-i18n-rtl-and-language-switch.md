# TASK-010: The app is Arabic-first with RTL, English switching, and a saved preference

- **Status:** Ready
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-003](TASK-003-frontend-platform-foundation.md), [TASK-009](TASK-009-shadcn-primitives-and-status-badge.md)
- **Blocked by:** None
- **Sources:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md), [DS-018](../design-system/README.md#ds-018), [DS-020](../design-system/README.md#ds-020), [ARCH-025](../ARCHITECTURE.md#arch-025)
- **Touches:** `frontend/src/shared/i18n/`, `frontend/src/shared/components/language-switch.tsx`, `frontend/src/app/providers.tsx`, `frontend/src/main.tsx`, `frontend/package.json`
- **Thread:** None
- **Issue:** [#14](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/14)

## What
The interface starts in Arabic with RTL, can switch to English with LTR, and remembers the chosen language.

**Out of scope:** translating feature pages (each feature task adds its namespace) and adding new languages.

## Why
[PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md) makes Arabic the default with an Arabic/English switch and a saved preference; [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md) chose react-i18next, and [ARCH-025](../ARCHITECTURE.md#arch-025) places the resources in `shared/i18n/`. [DS-018](../design-system/README.md#ds-018) and [DS-020](../design-system/README.md#ds-020) fix the logical-property and numeral rules. Without this task the app cannot meet its Arabic-first requirement.

## How
1. Install `i18next` and `react-i18next`; create `frontend/src/shared/i18n/index.ts` with `ar` (default) and `en`, fallback `ar`, and namespaces under `frontend/src/shared/i18n/locales/{ar,en}/` (`common.json` now, `<feature>.json` added by feature tasks).
2. Persist the choice in `localStorage` under `geowathiq.language`; on change set `<html lang>` and `<html dir>` (`rtl` for Arabic, `ltr` for English) and update the document title.
3. Add `frontend/src/shared/components/language-switch.tsx` using the shadcn dropdown/segmented pattern, showing العربية and English with the current one marked; label each option in its own language.
4. Use logical Tailwind properties and the RTL rules from the design system; do not mirror numbers, icons with fixed meaning (status), or map tiles.
5. Add formatters that always render Western digits (`ar-SA-u-nu-latn` for Arabic, `en-GB` for English) and use them for numbers, dates, and asset numbers ([DS-020](../design-system/README.md#ds-020)).

## Acceptance criteria
- **Given** a first visit with no saved preference, **When** the app loads, **Then** the language is Arabic, `<html dir="rtl">`, and the UI strings are Arabic.
- **Given** the language switch, **When** English is chosen, **Then** the interface becomes LTR and English, and a reload keeps English.
- **Given** Arabic is active, **When** a date, count, or asset number is displayed, **Then** it uses Western digits and the Arabic layout does not mirror the digits themselves.
- **Given** the switch, **When** it is operated by keyboard, **Then** both options are reachable and the current language is announced.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered.

## Spec changes
None.
