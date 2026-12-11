# TASK-010: The app is Arabic-first with RTL, English switching, and a saved preference

- **Status:** Done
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

## Implementation record

- **Started:** 2026-12-11
- **Finished:** 2026-12-11
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| `frontend/src/shared/i18n/index.ts` | Created | react-i18next init with `ar` default, `en` support, `ar` fallback, `common` namespace, `geowathiq.language` persistence, document `lang`/`dir`/title sync (How steps 1-2) |
| `frontend/src/shared/i18n/formatters.ts` | Created | Western-digit number/date formatters using `ar-SA-u-nu-latn` and `en-GB`, plus the asset-number formatter that keeps the backend token in Western digits (How step 5) |
| `frontend/src/shared/i18n/locales/ar/common.json` | Created | Arabic `common` namespace (app title, switch labels, placeholder strings) (How step 1) |
| `frontend/src/shared/i18n/locales/en/common.json` | Created | English `common` namespace (How step 1) |
| `frontend/src/shared/components/language-switch.tsx` | Created | Dropdown language switch; each option labelled in its own language and marked with a radio indicator (How step 3) |
| `frontend/src/app/providers.tsx` | Modified | Mounts `I18nextProvider` and initializes i18n before the app tree (How step 1) |
| `frontend/src/main.tsx` | Modified | Placeholder now renders localized strings, the switch, and sample date/count/asset-number output proving the formatters (How steps 2, 4-5) |
| `frontend/package.json`, `frontend/yarn.lock` | Modified | Added `i18next@27.2.12` and `react-i18next@18.0.3` (How step 1) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a first visit with no saved preference, When the app loads, Then the language is Arabic, `<html dir="rtl">`, and the UI strings are Arabic. | Fresh Playwright context: `html lang=ar`, `dir=rtl`, title/heading `جيو واثق`, body contains `منصة الواجهة جاهزة`, `localStorage.geowathiq.language=ar`. | Pass |
| 2 | Given the language switch, When English is chosen, Then the interface becomes LTR and English, and a reload keeps English. | Keyboard path: focus switch, `Enter` opens, `ArrowDown` + `Enter` selects English; `lang=en`, `dir=ltr`, English strings, title `GeoWathiq`, stored `en`; reload keeps all values. Mouse path back to Arabic also restores `rtl`/`ar`. | Pass |
| 3 | Given Arabic is active, When a date, count, or asset number is displayed, Then it uses Western digits and the Arabic layout does not mirror the digits themselves. | Arabic page text contains `1,234`, `AST-000123` inside `<bdi dir="ltr">`, `2026` in the date, and no Arabic-Indic/Extended Arabic-Indic digits (`[\u0660-\u0669\u06F0-\u06F9]`). | Pass |
| 4 | Given the switch, When it is operated by keyboard, Then both options are reachable and the current language is announced. | `Enter` on the focused trigger opens the menu; two `menuitemradio` options `العربية`/`English`; current option `aria-checked=true`; each option carries its own `lang`/`dir`. | Pass |

Commands run:
- `frontend`: `yarn add i18next react-i18next` → added `i18next@27.2.12`, `react-i18next@18.0.3` and updated `yarn.lock`.
- `frontend`: `yarn typecheck` → pass.
- `frontend`: `yarn lint` → pass (0 errors/warnings).
- `frontend`: `yarn format:check` → pass.
- `frontend`: `yarn build` → pass (`tsc -b && vite build`, 2462 modules).
- `frontend`: `$env:VITE_API_URL='http://localhost:3000/api/v1'; yarn build` → pass; production preview verified with the same checks as the dev server.
- Temporary Playwright harness against the Vite dev server and the production preview → all 30 checks passed; harness, logs, servers, and generated `frontend/dist` removed after verification.

### Deviations
- None. Importing the JSON locale files required no `tsconfig` change because TypeScript 6 resolves JSON under the existing bundler settings.

### Follow-ups
- `frontend/index.html` still statically declares `lang="en"` and the title `front-end` until the i18n module runs; set static Arabic defaults when a task next touches the HTML entry so pre-hydration attributes match the product default.
- Feature namespaces (`<feature>.json`) and the remaining hardcoded English strings/ARIA labels in shadcn primitives are added by their feature tasks and the [TASK-009](TASK-009-shadcn-primitives-and-status-badge.md) follow-up.
- Add permanent automated tests for default language, persistence, direction, keyboard switching, and Western-digit formatting in [TASK-018](TASK-018-test-foundations-and-auth-smoke.md); this task verified them with a temporary Playwright harness.
