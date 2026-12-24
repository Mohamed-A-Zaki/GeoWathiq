# TASK-074: Add assistant design tokens and Arabic/English assistant i18n strings

- **Status:** Done
- **Date:** 2026-12-24
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Build
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-053](../prds/PRD-053-ai-assistant-per-user-chats-page.md), [PRD-054](../prds/PRD-054-ai-assistant-shared-memory.md), [PRD-055](../prds/PRD-055-ai-assistant-reply-language.md), [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [TDR-002](../tdrs/TDR-002-react-vite-spa.md), [TDR-003](../tdrs/TDR-003-tailwind-v4.md), [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md), [DS-046](../design-system/README.md#ds-046), [DS-047](../design-system/README.md#ds-047), [DS-048](../design-system/README.md#ds-048), [DS-049](../design-system/README.md#ds-049), [DS-050](../design-system/README.md#ds-050), [DS-051](../design-system/README.md#ds-051), [DS-052](../design-system/README.md#ds-052), [DS-053](../design-system/README.md#ds-053), [DS-054](../design-system/README.md#ds-054), [ARCH-057](../ARCHITECTURE.md#arch-057)
- **Touches:** frontend/src/styles/theme.css, frontend/src/styles/theme.test.ts, frontend/src/shared/i18n/config.ts, frontend/src/shared/i18n/locales/ar/assistant.json, frontend/src/shared/i18n/locales/en/assistant.json, frontend/src/shared/i18n/i18n.test.ts
- **Thread:** None
- **Issue:** [#182](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/182)

## What

Add the `assistant.*` component-tier design tokens as aliases of existing semantic tokens in the Tailwind v4 theme and add the Arabic and English `assistant` i18n namespace used by the assistant components.

**Out of scope:** Assistant components and page ([TASK-076](TASK-076-assistant-conversation-list-components.md) to [TASK-080](TASK-080-assistant-chats-page-and-route.md)); new colors, fonts, spacing, radii, elevation, or motion values; changing existing tokens; backend strings; AI-generated reply text itself (the model follows the user's message language and UI strings cover only fixed interface copy).

## Why

[DS-054](../design-system/README.md#ds-054) requires the assistant to reuse the approved palette, typography, spacing, radii, elevation, and motion through new `assistant.*` tokens that are component-tier aliases of semantic tokens, and [ARCH-057](../ARCHITECTURE.md#arch-057) places assistant styles and i18n resources in the existing frontend style and i18n structure. [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md) requires Arabic-first copy with full English switching.

## How

1. Read the assistant token list in [tokens.md](../design-system/tokens.md) and [framework-mapping.md](../design-system/framework-mapping.md) and the component specs for [DS-046](../design-system/README.md#ds-046) to [DS-054](../design-system/README.md#ds-054); add the `--assistant-*` variables to `frontend/src/styles/theme.css` as `var(...)` aliases of the existing semantic tokens (surfaces, borders, primary tints, warning/maintenance tokens, status colors, radii, shadows), without introducing raw color literals or font families.
2. Add `assistant` namespace JSON files at `frontend/src/shared/i18n/locales/ar/assistant.json` and `.../en/assistant.json`, and register the namespace in `frontend/src/shared/i18n/config.ts` following the existing locale-file loading pattern. Include bilingual keys for: sidebar label and page title ("AI assistant" / "المساعد الذكي"), empty state title/description, conversation list actions (new chat, rename, delete and their dialogs, counters, validation, permanent-deletion warning), composer placeholder/status/send/shortcuts, streaming "Assistant is replying..." status, pending-action card labels and all statuses (pending, executed, failed, cancelled, superseded, expired) plus Confirm/Cancel and expired/error messages, memory button/dialog/empty state/clear/confirmation/toast, retry action, model unavailable and turn error messages, invalid/foreign conversation unavailable state, and role-refusal/inline error copy. Arabic is the default; English keys must exist for every Arabic key with no missing or empty values.
3. Do not hardcode user-visible strings in components later; keep key naming consistent with existing namespaces (camelCase, grouped by screen/section) and do not add backend error codes as translated keys unless the code already has a mapping pattern.
4. Extend/add tests: assert the new `--assistant-*` tokens resolve to existing semantic token aliases and add no new font family or raw palette values; assert ar/en assistant JSON files have identical key sets and non-empty strings and the namespace is registered in i18n config; keep existing i18n/theme tests passing.
5. Run the frontend tests for theme and i18n, frontend type check, lint on changed files, and format check; run `sdd_check.py linkify` and `check` after recording the result.

## Acceptance criteria

- **Given** `frontend/src/styles/theme.css`, **When** the assistant tokens are inspected, **Then** every `--assistant-*` token required by [DS-054](../design-system/README.md#ds-054) exists as an alias of an existing semantic token, no new color or font is introduced, and existing tokens are unchanged.
- **Given** the Arabic and English assistant namespace, **When** the files are compared, **Then** they have identical key sets, every value is non-empty, and the namespace is loaded by the i18n config so `t('assistant:...')` resolves in both languages.
- **Given** fixed assistant interface copy (sidebar, list, composer, confirmation card states, memory dialog, errors, unavailable state), **When** the keys are reviewed, **Then** Arabic and English copy covering those states exists in the namespace.
- **Given** the theme, i18n, frontend type check, lint on changed files, and format check, **When** they run, **Then** all pass.

## Blockers

None

## Open questions

None

## Planning decisions

Fully determined by the Approved specs listed in Sources; no options were offered.

## Spec changes

None

## Implementation record

- **Started:** 2026-12-24
- **Finished:** 2026-12-24
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/styles/theme.css | Modified | Added the `--assistant-*` component-tier token aliases inside `@theme static` (How step 1) |
| frontend/src/shared/i18n/locales/ar/assistant.json | Created | Arabic `assistant` namespace covering all fixed assistant copy and states (How step 2) |
| frontend/src/shared/i18n/locales/en/assistant.json | Created | English `assistant` namespace matching every Arabic key (How step 2) |
| frontend/src/shared/i18n/config.ts | Modified | Imported and registered the `assistant` namespace in resources and `ns` (How step 2) |
| frontend/src/styles/theme.test.ts | Modified | Added tests for required assistant tokens, semantic aliases, and absence of raw colors or fonts (How step 4) |
| frontend/src/shared/i18n/i18n.test.ts | Modified | Added assistant key-parity, non-empty value, copy-coverage, and both-language resolution tests (How step 4) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given `frontend/src/styles/theme.css`, When the assistant tokens are inspected, Then every `--assistant-*` token required by [DS-054](../design-system/README.md#ds-054) exists as an alias of an existing semantic token, no new color or font is introduced, and existing tokens are unchanged. | `theme.test.ts > design token mapping (DS-040) > adds the assistant component tokens as aliases without new colors or fonts` | Pass |
| 2 | Given the Arabic and English assistant namespace, When the files are compared, Then they have identical key sets, every value is non-empty, and the namespace is loaded by the i18n config so `t('assistant:...')` resolves in both languages. | `i18n.test.ts > assistant namespace > has identical, non-empty Arabic and English keys` and `registers the assistant namespace and resolves keys in both languages` | Pass |
| 3 | Given fixed assistant interface copy (sidebar, list, composer, confirmation card states, memory dialog, errors, unavailable state), When the keys are reviewed, Then Arabic and English copy covering those states exists in the namespace. | `i18n.test.ts > assistant namespace > covers the fixed assistant interface copy and states` plus manual review of both JSON files | Pass |
| 4 | Given the theme, i18n, frontend type check, lint on changed files, and format check, When they run, Then all pass. | `npm run test -- src/styles/theme.test.ts src/shared/i18n/i18n.test.ts`, `npm run typecheck`, `eslint` on the changed TS files, `prettier --check` on changed TS files and `npm run format:check` | Pass |

Commands run:
- `npm run test -- src/styles/theme.test.ts src/shared/i18n/i18n.test.ts` : 2 test files passed, 14 tests passed.
- `npm run typecheck` : passed (no errors).
- `.\node_modules\.bin\eslint.cmd src/styles/theme.test.ts src/shared/i18n/config.ts src/shared/i18n/i18n.test.ts` : passed (no output).
- `.\node_modules\.bin\prettier.cmd --check "src/styles/theme.test.ts" "src/shared/i18n/config.ts" "src/shared/i18n/i18n.test.ts"` and `npm run format:check` : passed after formatting `i18n.test.ts`.

### Deviations
None.

### Follow-ups
None.
