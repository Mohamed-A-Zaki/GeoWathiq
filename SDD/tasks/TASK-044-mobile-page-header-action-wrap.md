# TASK-044: Match the prototype mobile page-header wrapping so the Categories and Accounts actions move below the title

- **Status:** Done
- **Date:** 2026-12-19
- **Feature:** None (project-wide)
- **Kind:** Fix
- **Depends on:** [TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md), [TASK-032](TASK-032-accounts-visual-parity.md), [TASK-033](TASK-033-categories-visual-parity.md), [TASK-035](TASK-035-global-visual-check.md)
- **Blocked by:** None
- **Sources:** [PRD-005](../prds/PRD-005-responsive-web-access.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [DS-040](../design-system/README.md#ds-040), [components.md](../design-system/components.md), [ANSWERS-2026-12-18-visual-parity.md](../open-questions/ANSWERS-2026-12-18-visual-parity.md), [ANSWERS-2026-12-19-visual-parity-follow-ups.md](../open-questions/ANSWERS-2026-12-19-visual-parity-follow-ups.md), visual parity evidence (removed 2026-12-27 under [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md))
- **Touches:** frontend/src/shared/components/page-header.tsx, frontend/src/shared/components/page-header.test.tsx, frontend/src/features/categories/pages/CategoriesPage.test.tsx, frontend/src/features/users/pages/AccountsPage.test.tsx
- **Thread:** None
- **Issue:** [#150](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/150)

## What

At mobile width (<=640px), make the shared page header wrap long title/subtitle content and the primary action the way the prototype `.page-head` does, so the Categories and Accounts "Add" action sits on its own row below the title and subtitle in Arabic and English instead of sharing the title row. Keep desktop and compact header layout, page heading semantics, back links, and form headers unchanged.

**Out of scope:** Changing page title/subtitle copy (PRD copy wins), changing action button styles, filter bars, table layout, or other screens outside the shared page-header behavior.

## Why

[TASK-035](TASK-035-global-visual-check.md) finding F-02 records that at 390px the prototype `.page-head` (flex-wrap without a flex-growing title block) pushes the Add action onto its own row below the title/subtitle on Categories and Accounts, while the app's `PageHeader` gives the title block `flex-1 min-w-0` and pins the action with `shrink-0`, so the title/subtitle shrink and the action stays beside the title. [DS-040](../design-system/README.md#ds-040) makes the approved prototype the binding visual reference in layout, and [components.md](../design-system/components.md) Page header describes the prototype's wrapping header. [TASK-035](TASK-035-global-visual-check.md) only records and routes gaps, so this Fix task carries the correction.

## How

1. In `frontend/src/shared/components/page-header.test.tsx`, add regression assertions for the header's wrapping structure and action slot (title block not forced to fill the remaining row and action not pinned against wrapping, matching the prototype `.page-head` flex-wrap behavior) and for a header with an action in English and Arabic; run the test and confirm it fails against the current classes.
2. Update `frontend/src/shared/components/page-header.tsx` so the shared header reproduces prototype `.page-head` wrapping at mobile while preventing horizontal overflow and preserving the single `<h1>`, subtitle max-width, optional back control, and action buttons. Verify Categories and Accounts at 390px in Arabic and English wrap the Add action below the title/subtitle, and desktop 1440px/compact 900px remain on one row.
3. Update or add assertions in `CategoriesPage.test.tsx` and `AccountsPage.test.tsx` if header structure assertions are needed, then run those tests, `page-header.test.tsx`, the full frontend suite, type check, lint, format check, and production build. Recapture the `categories` and `accounts` cells in both locales with the visual capture script and confirm the mobile headers match the prototype; run `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify` and `check`.

## Acceptance criteria

- **Given** the Categories page at 390px in Arabic or English, **When** the header renders, **Then** the Add category action is on its own row below the title and subtitle as in the prototype, with no horizontal clipping.
- **Given** the Accounts page at 390px in Arabic or English, **When** the header renders, **Then** the Add account action is on its own row below the title and subtitle as in the prototype, with no horizontal clipping.
- **Given** desktop 1440px and compact 900px headers, **When** Categories, Accounts, and the asset form render, **Then** the header title, subtitle, back control, and action layout remain aligned with the prototype and unchanged from the prior verified state.
- **Given** the frontend header and page tests, full unit suite, type check, lint, format check, and production build, **When** they run after the fix, **Then** all pass.
- **Given** the recaptured categories and accounts mobile cells, **When** compared with the prototype under [DS-040](../design-system/README.md#ds-040), **Then** F-02 is resolved in Arabic and English without new page errors.

## Blockers

None

## Open questions

None

## Planning decisions

**Q1:** Should finding F-02 from the [TASK-035](TASK-035-global-visual-check.md) global visual check (mobile Categories and Accounts page-header action placement differs from the prototype) be routed as this Fix task?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Create and implement this Fix task so mobile page headers wrap the Add action below the title/subtitle like the prototype, then recapture the categories and accounts cells | yes | yes |
| B | Record the current single-row mobile header as an accepted deviation from [DS-040](../design-system/README.md#ds-040) | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner in writing on 2026-12-19 ([owner answer](../open-questions/ANSWERS-2026-12-19-visual-parity-follow-ups.md)).

## Spec changes

None. The prototype wrapping behavior is already the binding layout under [DS-040](../design-system/README.md#ds-040).

## Implementation record

- **Started:** 2026-12-19
- **Finished:** 2026-12-19
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/shared/components/page-header.tsx | Modified | Header now uses `justify-between`; without a back link the title block no longer has `flex-1` and the action slot is `min-w-0 flex-wrap` instead of `shrink-0`, so mobile headers wrap the action below the title like prototype `.page-head`; headers with a back link keep the prior `flex-1` title/`shrink-0` action layout so back-control and form headers stay unchanged (How step 2) |
| frontend/src/shared/components/page-header.test.tsx | Modified | Added regression tests for the wrapping structure (header `flex-wrap justify-between`, title block without `flex-1`, action slot `min-w-0 flex-wrap` without `shrink-0`) in English and with an Arabic header/action; existing back-link tests unchanged (How step 1) |
| frontend/src/features/categories/pages/CategoriesPage.test.tsx | Modified | First list test now asserts the Add category button is inside the banner and the Categories title block is not forced to `flex-1` (How step 3) |
| frontend/src/features/users/pages/AccountsPage.test.tsx | Modified | First list test now asserts the Add account button is inside the banner and the Accounts title block is not forced to `flex-1` (How step 3) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the Categories page at 390px in Arabic or English, When the header renders, Then the Add category action is on its own row below the title and subtitle as in the prototype, with no horizontal clipping | Recaptured `categories` cell comparison sheets `categories__en.png` / `categories__ar.png` reviewed: at 390px the Add category button sits on its own row below the title/subtitle at the inline start in both locales, matching the prototype, with no horizontal clipping; shared header regression tests + CategoriesPage test pass | Pass |
| 2 | Given the Accounts page at 390px in Arabic or English, When the header renders, Then the Add account action is on its own row below the title and subtitle as in the prototype, with no horizontal clipping | Recaptured `accounts` cell comparison sheets `accounts__en.png` / `accounts__ar.png` reviewed: at 390px the Add account button sits on its own row below the title/subtitle at the inline start in both locales, matching the prototype, with no horizontal clipping; shared header regression tests + AccountsPage test pass | Pass |
| 3 | Given desktop 1440px and compact 900px headers, When Categories, Accounts, and the asset form render, Then the header title, subtitle, back control, and action layout remain aligned with the prototype and unchanged from the prior verified state | Recaptured comparison sheets show Categories and Accounts at 1440px and 900px still keep the title/subtitle at the inline start and the Add action on the same row at the inline end as before; `AssetForm` own header CSS was not modified and `asset-form` evidence remains as recaptured in [TASK-043](TASK-043-asset-form-registration-date-hint.md); existing PageHeader back-link tests pass | Pass |
| 4 | Given the frontend header and page tests, full unit suite, type check, lint, format check, and production build, When they run after the fix, Then all pass | Targeted tests first failed 4 assertions against the old classes, then passed 41/41 across the three files; full `yarn --cwd frontend test` 74 files / 604 tests passed; `typecheck`, `lint`, `format:check`, and `build` all passed | Pass |
| 5 | Given the recaptured categories and accounts mobile cells, When compared with the prototype under [DS-040](../design-system/README.md#ds-040), Then F-02 is resolved in Arabic and English without new page errors | `VISUAL_FILTER=categories` and `VISUAL_FILTER=accounts` capture runs each produced 12 screenshots (6 app + 6 prototype) with 0 page errors; the 24 entries replaced only the matching entries in the 132-entry manifest; `build-comparison-sheets.mjs` regenerated `categories__ar.png`, `categories__en.png`, `accounts__ar.png`, and `accounts__en.png`; review confirms the mobile Add action now wraps below the title/subtitle as in the prototype; F-02 is recorded as resolved in `findings.json` and the evidence README | Pass |

Commands run: `yarn --cwd frontend test src/shared/components/page-header.test.tsx src/features/categories/pages/CategoriesPage.test.tsx src/features/users/pages/AccountsPage.test.tsx` (failed first with 4 failed assertions, then 41/41 passed); `yarn --cwd frontend prettier --write` on the four changed files, `format:check`, `typecheck`, `lint`; full `yarn --cwd frontend test` with approved default env values (`VITE_API_BASE_URL=/api/v1` and default tile URL/attribution) 74 files / 604 tests passed; `yarn --cwd frontend build`; local stack started (backend `http://localhost:3000`, Vite `http://127.0.0.1:5173`), `VISUAL_FILTER=categories node e2e/visual/capture-visual-parity.mjs`, manifest merge preserving 132 entries, `VISUAL_FILTER=categories node e2e/visual/build-comparison-sheets.mjs`, `VISUAL_FILTER=accounts node e2e/visual/capture-visual-parity.mjs`, manifest merge, `VISUAL_FILTER=accounts node e2e/visual/build-comparison-sheets.mjs`; `sdd_check.py linkify`, `check`, `index`.

### Deviations
- None. The action wrapper gains `flex-wrap min-w-0` only for headers without a back link; headers with a back link keep the prior classes so existing back-control layout is unchanged, and the AssetForm header remains untouched.

### Follow-ups
- None. [TASK-045](TASK-045-mobile-topbar-user-chip.md) (F-03) remains a separate `Ready` Fix task.
