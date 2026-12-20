# TASK-031: Align the sign-in and not-authorized views with the approved prototype under DS-040

- **Status:** Done
- **Date:** 2026-12-18
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-007](TASK-007-signin-and-route-guards-frontend.md), [TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md), [TASK-030](TASK-030-app-shell-visual-parity.md)
- **Blocked by:** None
- **Sources:** [PRD-001](../prds/PRD-001-user-roles-and-permissions.md), [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-006](../prds/PRD-006-username-and-authentication.md), [PRD-007](../prds/PRD-007-unauthorized-access-handling.md), [PRD-010](../prds/PRD-010-session-duration.md), [PRD-041](../prds/PRD-041-supported-browsers.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [TDR-006](../tdrs/TDR-006-tanstack-query.md), [TDR-014](../tdrs/TDR-014-stateless-jwt-cookie.md), [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md), [DS-001](../design-system/README.md#ds-001), [DS-002](../design-system/README.md#ds-002), [DS-004](../design-system/README.md#ds-004), [DS-005](../design-system/README.md#ds-005), [DS-008](../design-system/README.md#ds-008), [DS-010](../design-system/README.md#ds-010), [DS-012](../design-system/README.md#ds-012), [DS-013](../design-system/README.md#ds-013), [DS-017](../design-system/README.md#ds-017), [DS-018](../design-system/README.md#ds-018), [DS-023](../design-system/README.md#ds-023), [DS-024](../design-system/README.md#ds-024), [DS-031](../design-system/README.md#ds-031), [DS-039](../design-system/README.md#ds-039), [DS-040](../design-system/README.md#ds-040)
- **Touches:** frontend/src/features/auth/pages, frontend/src/features/auth, frontend/src/app/guards, frontend/src/shared/i18n/locales/ar/auth.json, frontend/src/shared/i18n/locales/en/auth.json, frontend/src/shared/i18n/locales/ar/common.json, frontend/src/shared/i18n/locales/en/common.json
- **Thread:** None
- **Issue:** [#137](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/137)

## What

Bring the Sign in page and the Not-authorized view to visual parity with the approved prototype under [DS-040](../design-system/README.md#ds-040) without altering authentication, session, guard, or security behavior.

**Out of scope:** Auth API or session logic changes, shell layout ([TASK-030](TASK-030-app-shell-visual-parity.md)), token/primitive internals ([TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md)), and adding demo login/role-switch controls.

## Why

[DS-040](../design-system/README.md#ds-040) makes the prototype's layout, ordering, colors, and components binding for all eight screens excluding demo-only elements. Sign in is the first screen every user sees and the not-authorized view is the required 403 experience, so both must match the prototype while keeping [PRD-006](../prds/PRD-006-username-and-authentication.md)/[PRD-007](../prds/PRD-007-unauthorized-access-handling.md) security and product copy.

## How

1. Restyle `SignInPage` to the prototype two-column `.login-wrap` (`1fr 1fr`, `color.surface.subtle`): brand panel with prototype gradient, 40px logo mark, brand heading 32px/700 and paragraph, localized `login_points` list with check icons; brand panel hidden at ≤980px; form panel with language switch topline, `.login-card` max-width 400px padding 28px radius 8px border 1px `shadow.md`, heading 22px/700, subtitle, username and password fields with leading icons, generic error alert, and full-width primary submit button.
2. Keep all demo-only sign-in elements excluded: no prefilled demo credentials, no demo admin/viewer buttons, no demo error trigger, no demo loading buttons, and no demo `login-foot`/`shell-foot` text; if the current page has any of these demo helpers, remove them. Keep product copy and localized strings in both Arabic and English.
3. Ensure username/password inputs follow page direction per [DS-023](../design-system/README.md#ds-023)/[DS-031](../design-system/README.md#ds-031) (no forced `dir="ltr"` or `dir="auto"`), labels and help/error text stay associated, error alert uses `role="alert"`, and controls keep 44px invisible touch hit areas and visible focus.
4. Apply the prototype's input focus styling to any auth inputs not already using the shared input primitive, and preserve session query/redirect/language-persistence behavior from [TASK-007](TASK-007-signin-and-route-guards-frontend.md) unchanged.
5. Restyle the not-authorized view to the prototype `.unauth` layout: centered min-height 420px area with 32px padding, code `403` 52px/700 in `color.secondary.200`, `h2` 18px, explanation 13px muted max-width 380px, and a button back to dashboard home; keep localized strings and route-guard behavior unchanged.
6. Update SignInPage/not-authorized tests for the two-column layout classes, hidden demo elements absence, generic error alert, language switch before sign-in, 403 view content, and mobile/compact rules; run frontend typecheck, lint, format:check, tests, and build.

## Acceptance criteria

- **Given** the Sign in page at >980px in Arabic and English, **When** compared with the approved prototype under [DS-040](../design-system/README.md#ds-040), **Then** the two-column brand/form layout, logo, heading, `login_points`, card sizing/shadow, language switch, icon inputs, and submit button match the prototype excluding demo-only elements.
- **Given** a ≤980px viewport, **When** the Sign in page renders, **Then** the brand panel is hidden and the form panel/card remains centered, usable, and unclipped.
- **Given** the Sign in page, **When** inspected for demo-only elements, **Then** no prefilled demo credentials, demo login buttons, demo error/loading triggers, or demo footer text appear, and failed sign-in shows the localized generic error alert without revealing which field was wrong.
- **Given** the not-authorized view, **When** an unauthorized route or 403 response occurs, **Then** the prototype 403 code/title/explanation/back-to-dashboard button render in the active language and never reveal admin-only data.
- **Given** Arabic RTL and English LTR, **When** the sign-in and not-authorized views render, **Then** direction follows `<html lang dir>` with logical layout and no forced input direction.
- **Given** the auth frontend code, **When** typecheck, lint, format:check, tests, and build run, **Then** all pass.

## Blockers

None. All listed dependencies are `Done` (Q1 approved 2026-12-18, [owner answer](../open-questions/ANSWERS-2026-12-18-parity-tasks-and-stage.md)).

## Open questions

None

## Planning decisions

**Q1:** Should [TASK-031](TASK-031-signin-and-not-authorized-visual-parity.md) be executed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040)?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040) | ✅ | ✅ |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner in writing on 2026-12-18 ([owner answer](../open-questions/ANSWERS-2026-12-18-parity-tasks-and-stage.md)).

## Spec changes

None. [DS-040](../design-system/README.md#ds-040) and the aligned design-system files were recorded through the 2026-12-18 visual-parity answer ([ANSWERS-2026-12-18-visual-parity.md](../open-questions/ANSWERS-2026-12-18-visual-parity.md)).

## Implementation record

- **Started:** 2026-12-18
- **Finished:** 2026-12-18
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/features/auth/pages/SignInPage.tsx | Updated | [DS-040](../design-system/README.md#ds-040) two-column sign-in layout with brand panel gradient/circles/logo/points, compact hiding, form card tokens, topline brand mark and `LanguageSwitch`, icon inputs with hints, generic error alert, and full-width primary submit with loading state; removed all demo-only elements and preserved auth/session/redirect behavior (How steps 1-4) |
| frontend/src/features/auth/pages/SignInPage.test.tsx | Updated | Layout/token assertions, brand panel hiding at compact, demo-element absence, empty fields, generic error alert, language switch before sign-in, hint/association, direction, and submit button tests (How step 6) |
| frontend/src/app/guards/NotAuthorizedPage.tsx | Updated | Prototype `.unauth` 403 layout with centered 420px/32px container, 403 code, 18px title, muted explanation, and primary dashboard link; route-guard behavior unchanged (How step 5) |
| frontend/src/app/guards/RequireRole.test.tsx | Updated | 403 code/layout/back-button assertions in English and Arabic while keeping the Viewer signed in (How step 6) |
| frontend/src/shared/i18n/locales/ar/auth.json | Updated | Arabic brand tagline, description, `login_points`, and username/password hints (How steps 1-2) |
| frontend/src/shared/i18n/locales/en/auth.json | Updated | English brand tagline, description, `login_points`, and username/password hints (How steps 1-2) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the Sign in page at >980px in Arabic and English, When compared with the approved prototype under [DS-040](../design-system/README.md#ds-040), Then the two-column brand/form layout, logo, heading, `login_points`, card sizing/shadow, language switch, icon inputs, and submit button match the prototype excluding demo-only elements. | `SignInPage.test.tsx > renders the two-column prototype layout with brand panel, points, and card tokens`; `SignInPage.test.tsx > places the language switch in the card topline before sign-in`; `SignInPage.test.tsx > keeps username and password fields associated with labels, hints, and errors`. | Pass |
| 2 | Given a ≤980px viewport, When the Sign in page renders, Then the brand panel is hidden and the form panel/card remains centered, usable, and unclipped. | `SignInPage.test.tsx` asserts `max-compact:hidden` on the brand panel and `max-compact:grid-cols-1` on the main grid; the form section keeps `min-w-0` and centered layout. | Pass |
| 3 | Given the Sign in page, When inspected for demo-only elements, Then no prefilled demo credentials, demo login buttons, demo error/loading triggers, or demo footer text appear, and failed sign-in shows the localized generic error alert without revealing which field was wrong. | `SignInPage.test.tsx > keeps demo-only sign-in elements out and leaves credentials empty`; `SignInPage.test.tsx > shows a generic error alert for invalid credentials and clears the password`; `router.test.tsx > ...` generic error path. | Pass |
| 4 | Given the not-authorized view, When an unauthorized route or 403 response occurs, Then the prototype 403 code/title/explanation/back-to-dashboard button render in the active language and never reveal admin-only data. | `RequireRole.test.tsx > renders the 403 not-authorized view...`; `RequireRole.test.tsx` Arabic RTL assertions; `router.test.tsx` Viewer `/categories` and `/accounts` paths; `route-manifests.test.tsx`, `AccountsPage.test.tsx`, `CategoriesPage.test.tsx`. | Pass |
| 5 | Given Arabic RTL and English LTR, When the sign-in and not-authorized views render, Then direction follows `<html lang dir>` with logical layout and no forced input direction. | `SignInPage.test.tsx > follows the active language direction without forcing direction on inputs`; Arabic and English language-switch assertions in `SignInPage.test.tsx` and `RequireRole.test.tsx`. | Pass |
| 6 | Given the auth frontend code, When typecheck, lint, format:check, tests, and build run, Then all pass. | `yarn typecheck`, `yarn lint`, `yarn format:check`, `yarn test`, `yarn build`. | Pass |

Commands run from `frontend/`: `yarn typecheck` : passed; `yarn lint` : passed; `yarn format:check` : passed; `yarn test` : 72 files / 586 tests passed; `yarn build` : passed (Vite built successfully, existing chunk-size warning only).

### Deviations
- The not-authorized title stays an `<h1>` styled at 18px instead of the `h2` mentioned in How step 5, and the sign-in page keeps the card title as its single `<h1>` with the 32px brand tagline as `<p>`. Existing route-guard, page, router, and E2E tests outside this task's `Touches` expect level-1 headings for these views (`router.test.tsx`, `route-manifests.test.tsx`, `AccountsPage.test.tsx`, `CategoriesPage.test.tsx`, `e2e/auth.spec.ts`); keeping heading levels preserves those expectations while matching the prototype's visual typography.
- Sign-in brand strings and field hints were added under `signIn.brand` and `signIn.usernameHint`/`signIn.passwordHint` in `ar/auth.json` and `en/auth.json`; `common.json` was unchanged because the prototype brand mark reuses existing `common.app.title` and `shell.brand.sublabel`.
- Input icons use the existing [DS-040](../design-system/README.md#ds-040) `--input-icon-*` and `--icon-size-sm` tokens from `theme.css` without modifying `theme.css` (outside `Touches`).

### Follow-ups
- [TASK-035](TASK-035-global-visual-check.md) remains `Blocked` until [TASK-032](TASK-032-accounts-visual-parity.md) and [TASK-033](TASK-033-categories-visual-parity.md) are Done; [TASK-031](TASK-031-signin-and-not-authorized-visual-parity.md) is Done.
