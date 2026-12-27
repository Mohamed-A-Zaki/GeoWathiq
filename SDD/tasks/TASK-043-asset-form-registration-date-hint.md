# TASK-043: Show the prototype hint value in the asset form create-mode registration-date field

- **Status:** Done
- **Date:** 2026-12-19
- **Feature:** None (project-wide)
- **Kind:** Fix
- **Depends on:** [TASK-016](TASK-016-asset-form-frontend.md), [TASK-035](TASK-035-global-visual-check.md)
- **Blocked by:** None
- **Sources:** [PRD-005](../prds/PRD-005-responsive-web-access.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [DS-036](../design-system/README.md#ds-036), [DS-040](../design-system/README.md#ds-040), [components.md](../design-system/components.md), [ANSWERS-2026-12-18-visual-parity.md](../open-questions/ANSWERS-2026-12-18-visual-parity.md), [ANSWERS-2026-12-19-visual-parity-follow-ups.md](../open-questions/ANSWERS-2026-12-19-visual-parity-follow-ups.md), visual parity evidence (removed 2026-12-27 under [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md))
- **Touches:** frontend/src/features/assets/components/form/AssetForm.tsx, frontend/src/features/assets/components/form/AssetForm.test.tsx
- **Thread:** None
- **Issue:** [#149](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/149)

## What

When adding a new asset (create mode), render the localized automatic registration-date hint inside the read-only Registration date field instead of `-`, matching the approved prototype and [DS-040](../design-system/README.md#ds-040). Keep edit-mode registration dates, the helper text under the field, and the asset-number field as they are.

**Out of scope:** The prototype's sample asset number `AST-000000` and the create-mode asset-number `-` fallback ([DS-040](../design-system/README.md#ds-040)'s ambiguity resolution names only the registration-date hint); edit-mode behavior; validation, payload, limits, other form fields, other screens, or design tokens.

## Why

[TASK-035](TASK-035-global-visual-check.md) finding F-01 records that the create-mode Registration date read-only box shows `-` in Arabic and English at all three widths, while the prototype shows the hint text `Automatic, Gregorian date in Riyadh time` / `تلقائي، تاريخ ميلادي بتوقيت الرياض` inside the field. [DS-040](../design-system/README.md#ds-040) ambiguity resolution explicitly says "the create-mode registration-date field shows the prototype hint", and [components.md](../design-system/components.md) Form field says "create-mode registration-date shows the prototype hint value". `AssetForm.tsx` currently renders `<span>-</span>` when `editAsset` is falsy. [TASK-035](TASK-035-global-visual-check.md) only records and routes gaps, so this Fix task carries the correction.

## How

1. In `frontend/src/features/assets/components/form/AssetForm.test.tsx`, add regression assertions that in create mode in Arabic and English the `registration-date-readonly` element contains the localized `asset-form:fields.registrationDateHint` text and not only `-`, that edit mode still renders the formatted date, and that the asset-number fallback remains unchanged. Run the test and confirm the new create-mode assertions fail against the current code.
2. In `frontend/src/features/assets/components/form/AssetForm.tsx`, change the create-mode Registration date branch to display `t('fields.registrationDateHint')` instead of `<span>-</span>`, preserving the edit-mode `formatDate(editAsset.createdAt, undefined, language)` rendering, the helper text paragraph, and the read-only element attributes.
3. Run the asset form tests, the full frontend unit suite, type check, lint, format check, and production build. Recapture the `asset-form` cell in both locales with `VISUAL_FILTER=asset-form node e2e/visual/capture-visual-parity.mjs` against the running local stack and confirm the Registration date box now matches the prototype in the new screenshots; run `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify` and `check`.

## Acceptance criteria

- **Given** the asset form opened at `/assets/new` in Arabic or English, **When** it renders, **Then** the read-only Registration date field displays the localized automatic hint text and not `-`.
- **Given** an existing asset opened for editing in Arabic or English, **When** the form renders, **Then** the read-only Registration date field still displays the formatted registration date and the rest of the form is unchanged.
- **Given** the create-mode asset form, **When** it renders, **Then** the asset-number field fallback, both helper texts, labels, accessibility attributes, and layout below the field are unchanged.
- **Given** the frontend asset form tests, full unit suite, type check, lint, format check, and production build, **When** they run after the fix, **Then** all pass.
- **Given** the recaptured asset-form visual cell, **When** compared with the prototype under [DS-040](../design-system/README.md#ds-040), **Then** F-01 is resolved in Arabic and English at desktop, compact, and mobile widths without new page errors.

## Blockers

None

## Open questions

None

## Planning decisions

**Q1:** Should finding F-01 from the [TASK-035](TASK-035-global-visual-check.md) global visual check (create-mode Registration date read-only value shows `-` instead of the prototype hint) be routed as this Fix task?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Create and implement this Fix task to show the prototype hint in the create-mode Registration date field, then recapture the asset-form cell | yes | yes |
| B | Record the difference as an accepted deviation from [DS-040](../design-system/README.md#ds-040) and leave the form unchanged | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner in writing on 2026-12-19 ([owner answer](../open-questions/ANSWERS-2026-12-19-visual-parity-follow-ups.md)); the create-mode asset number stays `-` plus helper text per the same answer (Q4, option A).

## Spec changes

None. The expected value is already recorded in [DS-040](../design-system/README.md#ds-040) and [components.md](../design-system/components.md).

## Implementation record

- **Started:** 2026-12-19
- **Finished:** 2026-12-19
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/features/assets/components/form/AssetForm.tsx | Modified | Create-mode Registration date branch now renders `t('fields.registrationDateHint')` inside the read-only box instead of the dash placeholder; edit mode, helper text, attributes, and the asset-number fallback are unchanged (How step 2) |
| frontend/src/features/assets/components/form/AssetForm.test.tsx | Modified | Create-mode default assertion now expects the localized hint, a new regression test covers Arabic and English hint text plus the unchanged asset-number fallback, and the edit-mode test asserts the formatted date is not replaced by the hint (How step 1) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the asset form opened at `/assets/new` in Arabic or English, When it renders, Then the read-only Registration date field displays the localized automatic hint text and not `-` | `yarn --cwd frontend test src/features/assets/components/form/AssetForm.test.tsx` first failed the two updated create-mode assertions against the old code (box still rendered the dash), then passed 24/24 after the change, including the Arabic/English hint regression test | Pass |
| 2 | Given an existing asset opened for editing in Arabic or English, When the form renders, Then the read-only Registration date field still displays the formatted registration date and the rest of the form is unchanged | Existing edit-mode tests passed; the updated edit-mode assertion confirms the read-only box shows `11/12/2026` and not the automatic hint, and the asset-number box still shows `AST-000123` | Pass |
| 3 | Given the create-mode asset form, When it renders, Then the asset-number field fallback, both helper texts, labels, accessibility attributes, and layout below the field are unchanged | Existing assertions for the asset-number fallback dash, helper texts, labels, and read-only semantics passed; the new test asserts the create-mode `asset-number-readonly` box still shows the dash placeholder | Pass |
| 4 | Given the frontend asset form tests, full unit suite, type check, lint, format check, and production build, When they run after the fix, Then all pass | AssetForm tests 24/24; full `yarn --cwd frontend test` 74 files / 602 tests passed; `typecheck`, `lint`, `format:check`, and `build` all passed | Pass |
| 5 | Given the recaptured asset-form visual cell, When compared with the prototype under [DS-040](../design-system/README.md#ds-040), Then F-01 is resolved in Arabic and English at desktop, compact, and mobile widths without new page errors | `VISUAL_FILTER=asset-form node e2e/visual/capture-visual-parity.mjs` captured 12 screenshots (6 app + 6 prototype) with 0 page errors; entries were merged back into the 132-entry manifest; `VISUAL_FILTER=asset-form node e2e/visual/build-comparison-sheets.mjs` regenerated `comparison/asset-form__ar.png` and `comparison/asset-form__en.png`. Review of both sheets confirms the localized hint now fills the create-mode box at all three widths as in the prototype; F-01 is recorded as resolved in `findings.json` and the evidence README | Pass |

Commands run: `yarn --cwd frontend test src/features/assets/components/form/AssetForm.test.tsx` (failed first on the two updated create-mode assertions, then 24/24 passed); `yarn --cwd frontend test` with `VITE_API_BASE_URL=/api/v1` and the approved default tile values (initially 2 unrelated failures because the git-ignored local `frontend/.env` holds trial URLs overriding the approved defaults; isolated `src/app/router.test.tsx` 9/9 passed and the full run passed 74/74 files, 602/602 tests with the approved defaults); `yarn --cwd frontend typecheck`, `yarn --cwd frontend lint`, `yarn --cwd frontend format:check` (after Prettier formatting `AssetForm.test.tsx`), `yarn --cwd frontend build`; local stack started for the visual recapture (backend `http://localhost:3000`, Vite `http://127.0.0.1:5173`), `VISUAL_FILTER=asset-form node e2e/visual/capture-visual-parity.mjs`, manifest merge preserving all 132 entries, `VISUAL_FILTER=asset-form node e2e/visual/build-comparison-sheets.mjs`; `sdd_check.py linkify`, `check`, `index`.

### Deviations
- None. The recaptured manifest entries replaced only the 12 `asset-form` entries and the comparison sheets replaced only `asset-form__ar.png` and `asset-form__en.png`; all other evidence stayed untouched.

### Follow-ups
- None. [TASK-044](TASK-044-mobile-page-header-action-wrap.md) (F-02) and [TASK-045](TASK-045-mobile-topbar-user-chip.md) (F-03) remain separate `Ready` Fix tasks.
