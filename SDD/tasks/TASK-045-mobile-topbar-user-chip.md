# TASK-045: Hide the whole user chip in the mobile topbar to match the prototype

- **Status:** Done
- **Date:** 2026-12-19
- **Feature:** None (project-wide)
- **Kind:** Fix
- **Depends on:** [TASK-030](TASK-030-app-shell-visual-parity.md), [TASK-035](TASK-035-global-visual-check.md)
- **Blocked by:** None
- **Sources:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [DS-040](../design-system/README.md#ds-040), [components.md](../design-system/components.md), [ANSWERS-2026-12-18-visual-parity.md](../open-questions/ANSWERS-2026-12-18-visual-parity.md), [ANSWERS-2026-12-19-visual-parity-follow-ups.md](../open-questions/ANSWERS-2026-12-19-visual-parity-follow-ups.md), visual parity evidence (removed 2026-12-27 under [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md))
- **Touches:** frontend/src/app/layouts/AppShell.tsx, frontend/src/app/layouts/AppShell.test.tsx
- **Thread:** None
- **Issue:** [#151](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/151)

## What

At mobile width (<=640px), hide the entire user chip (avatar and text) in the authenticated topbar so the topbar shows only brand, language switch, and logout, matching the prototype `.user-chip.hide-sm` behavior in Arabic and English. Keep the user chip with avatar, name, and role at compact (641-980px) and desktop widths, and keep language switch and logout available.

**Out of scope:** Changing the language switch icon, logout button, avatar styling above 640px, session/user data behavior, sign-in page, or other screens. The `components.md` Shell topbar alignment was recorded during planning ([owner answer 2026-12-19](../open-questions/ANSWERS-2026-12-19-visual-parity-follow-ups.md)) and is not edited during implementation.

## Why

[TASK-035](TASK-035-global-visual-check.md) finding F-03 records that at 390px the prototype hides the whole `.user-chip` element via `hide-sm` (topbar shows brand, language switch, and logout only), while the app hides only the name/role spans and keeps the 28px avatar circle visible on every authenticated shell screen. [DS-040](../design-system/README.md#ds-040) makes the prototype the binding visual reference; [components.md](../design-system/components.md) Shell topbar originally said "text hidden <=640px", which conflicted with the prototype. [TASK-030](TASK-030-app-shell-visual-parity.md) was implemented from that wording, so this was both a spec ambiguity and a visual gap routed by [TASK-035](TASK-035-global-visual-check.md). On 2026-12-19 the technical owner chose to adopt the prototype behavior ([owner answer](../open-questions/ANSWERS-2026-12-19-visual-parity-follow-ups.md)); `components.md` was aligned to "whole user chip hidden ≤640px" before this task became Ready, and this Fix task carries the code correction.

## How

1. In `frontend/src/app/layouts/AppShell.test.tsx`, add regression assertions that at `max-mobile` the whole `data-slot="user-chip"` element is hidden (hidden class on the chip container or not rendered), while the language switch and logout remain available, and that the chip remains visible with avatar, name, and role at compact/desktop; run the test and confirm the new mobile assertion fails against the current code.
2. In `frontend/src/app/layouts/AppShell.tsx`, move the responsive hiding from the text spans to the user-chip container so the entire chip is hidden at `max-mobile` without affecting compact/desktop layout or accessibility of the remaining controls.
3. Run `AppShell.test.tsx`, the full frontend unit suite, type check, lint, format check, and production build. Recapture the authenticated visual matrix cells in both locales with the visual capture script and confirm mobile topbars show only brand, language switch, and logout as in the prototype; run `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify` and `check`.

## Acceptance criteria

- **Given** any authenticated shell screen at 390px in Arabic or English, **When** the topbar renders, **Then** the user chip (avatar and text) is hidden and the brand, language switch, and logout button remain visible and keyboard accessible without clipping or overflow.
- **Given** the authenticated shell at 641px or wider (compact and desktop), **When** the topbar renders, **Then** the user chip still shows the avatar initials, localized user name, and localized role as before.
- **Given** the shell tests, full frontend unit suite, type check, lint, format check, and production build, **When** they run after the fix, **Then** all pass.
- **Given** the recaptured authenticated mobile cells, **When** compared with the prototype under [DS-040](../design-system/README.md#ds-040), **Then** F-03 is resolved in Arabic and English without new page errors.
- **Given** the aligned [components.md](../design-system/components.md) Shell topbar wording, **When** the mobile topbar renders at 390px, **Then** it follows that wording (whole user chip hidden at ≤640px while brand, language switch, and logout remain visible).

## Blockers

None

## Open questions

None

## Planning decisions

**Q1:** Should finding F-03 from the [TASK-035](TASK-035-global-visual-check.md) global visual check (mobile topbar keeps the user-chip avatar while the prototype hides the whole user chip at <=640px, and `components.md` says only text is hidden) be routed as this Fix task?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Align `components.md` to the prototype ("user chip hidden <=640px") through `task-planner`, create and implement this Fix task to hide the whole chip at mobile, then recapture the authenticated cells | yes | yes |
| B | Keep the current avatar-only mobile chip per the existing `components.md` wording and record this as an accepted prototype deviation | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner in writing on 2026-12-19 ([owner answer](../open-questions/ANSWERS-2026-12-19-visual-parity-follow-ups.md)).

## Spec changes

- [components.md](../design-system/components.md) Shell topbar user-chip wording updated during planning from "text hidden ≤640px" to "whole user chip hidden ≤640px" (and the User chip / account bullet aligned), matching the approved prototype under [DS-040](../design-system/README.md#ds-040) and the written owner answer ([ANSWERS-2026-12-19-visual-parity-follow-ups.md](../open-questions/ANSWERS-2026-12-19-visual-parity-follow-ups.md)); recorded for [task-planner](README.md).

## Implementation record

- **Started:** 2026-12-19
- **Finished:** 2026-12-19
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/app/layouts/AppShell.tsx | Modified | Moved `max-mobile:hidden` from the user-chip text span to the `data-slot="user-chip"` container and removed it from the inner span, so the whole chip (avatar initials, name, role) is hidden at <=640px while compact/desktop keep the chip and the language switch/logout remain visible (How step 2) |
| frontend/src/app/layouts/AppShell.test.tsx | Modified | Replaced the old "chip text hidden, avatar stays" assertion with a regression test that the whole user chip carries `max-mobile:hidden` while remaining visible with initials, localized name, and role at compact/desktop, and that language switch and logout stay available without `max-mobile:hidden` (How step 1) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given any authenticated shell screen at 390px in Arabic or English, When the topbar renders, Then the user chip (avatar and text) is hidden and the brand, language switch, and logout button remain visible and keyboard accessible without clipping or overflow. | `AppShell.test.tsx` asserts the `user-chip` container has `max-mobile:hidden` and the test first failed against the old classes, then passed 11/11 after the fix; recaptured 18 comparison sheets across the nine authenticated shell cells (ar/en) show the 390px app topbar with brand, language switch, and logout only, no chip and no overflow | Pass |
| 2 | Given the authenticated shell at 641px or wider (compact and desktop), When the topbar renders, Then the user chip still shows the avatar initials, localized user name, and localized role as before. | `AppShell.test.tsx` keeps the compact/desktop assertions (chip not `hidden`/`max-compact:hidden`, still contains `Te`, `Test Admin`, `System Admin`, avatar sizing/color classes); recaptured comparison sheets at 900px and 1440px show the chip unchanged in both locales | Pass |
| 3 | Given the shell tests, full frontend unit suite, type check, lint, format check, and production build, When they run after the fix, Then all pass. | `AppShell.test.tsx` 11/11 passed after the fix; full `yarn --cwd frontend test` with approved default env values passed 74 files / 604 tests; `typecheck`, `lint`, `format:check`, and `build` all passed | Pass |
| 4 | Given the recaptured authenticated mobile cells, When compared with the prototype under [DS-040](../design-system/README.md#ds-040), Then F-03 is resolved in Arabic and English without new page errors. | `VISUAL_FILTER` runs for the nine cells each produced 12 screenshots (6 app + 6 prototype) with 0 page errors; the 108 entries replaced only the matching entries in the 132-entry manifest; `build-comparison-sheets.mjs` regenerated the 18 comparison sheets; reviewed sheets show the mobile topbar matches the prototype in ar and en; F-03 is recorded as resolved in `findings.json` and the evidence README | Pass |
| 5 | Given the aligned components.md Shell topbar wording, When the mobile topbar renders at 390px, Then it follows that wording (whole user chip hidden at <=640px while brand, language switch, and logout remain visible). | At 390px the chip container carries `max-mobile:hidden` so the whole chip is hidden; screenshots confirm brand, language switch, and logout are the only topbar items. `components.md` wording was aligned during planning (Spec changes) and was not edited by this task | Pass |

Commands run: `yarn --cwd frontend test src/app/layouts/AppShell.test.tsx` (failed the new assertion against the old code with 1 failed test, then passed 11/11 after the fix); `yarn --cwd frontend prettier --write src/app/layouts/AppShell.tsx src/app/layouts/AppShell.test.tsx`, `format:check`, `typecheck`, `lint`; full `yarn --cwd frontend test` with approved default env values (`VITE_API_BASE_URL=/api/v1`, default tile URL/attribution) passed 74 files / 604 tests; `yarn --cwd frontend build`; local stack started (backend `http://localhost:3000`, Vite `http://127.0.0.1:5173`); `VISUAL_FILTER=<cell> node e2e/visual/capture-visual-parity.mjs` for each of the nine authenticated shell cells, manifest merge preserving 132 entries, `VISUAL_FILTER=<cell> node e2e/visual/build-comparison-sheets.mjs` for all nine cells; `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify`, `check`, `index`.

### Deviations
- None.

### Follow-ups
- None. All three findings routed by [TASK-035](TASK-035-global-visual-check.md) are now resolved; the existing [TASK-040](TASK-040-fix-not-authorized-contrast.md) spec-sync follow-up for accepted deviation A-01 remains as recorded by [TASK-035](TASK-035-global-visual-check.md) and is not part of this task.
