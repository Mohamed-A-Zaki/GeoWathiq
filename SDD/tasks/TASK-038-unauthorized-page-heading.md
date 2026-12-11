# TASK-038: The "not authorized" page exposes a page heading

- **Status:** Done
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Fix
- **Depends on:** [TASK-014](TASK-014-login-session-and-route-guard.md)
- **Blocked by:** None
- **Sources:** [PRD-007](../prds/PRD-007-unauthorized-access-handling.md), [DS-017](../design-system/README.md#ds-017)
- **Touches:** `frontend/src/app/pages/UnauthorizedPage.tsx`
- **Thread:** None
- **Issue:** [#42](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/42)

## What
The `/403` page renders its "not authorized" title as the page's single `<h1>`.

**Out of scope:** the temporary `/change-password` placeholder heading (replaced by [TASK-016](TASK-016-forced-password-change-screen.md)) and the shell's page headings ([TASK-015](TASK-015-app-shell-and-role-navigation.md)).

## Why
[PRD-007](../prds/PRD-007-unauthorized-access-handling.md) requires the "not authorized" message, and [DS-017](../design-system/README.md#ds-017) with `SDD/design-system/accessibility.md` requires one `<h1>` per page with headings in order. [TASK-014](TASK-014-login-session-and-route-guard.md)'s `UnauthorizedPage` renders the title only as a `div`-based `AlertTitle`, so the page has no heading for screen-reader and outline navigation. Found in the code review of [TASK-014](TASK-014-login-session-and-route-guard.md).

## How
1. In `frontend/src/app/pages/UnauthorizedPage.tsx`, render the localized `unauthorized.title` in an `<h1>` (for example an `h1` with the `text-lg font-semibold` class inside `AlertTitle`, matching `LoginPage`), keeping the alert, the message, and the back link unchanged.
2. Keep the heading inside `<main>` and confirm the layout stays correct in RTL and LTR.

## Acceptance criteria
- **Given** an authenticated user opens `/403`, **When** the page renders, **Then** the document contains exactly one `<h1>` carrying the localized "not authorized" title.
- **Given** the page in Arabic and in English, **When** it renders, **Then** the heading text is localized and the message and back link are unchanged.
- **Given** keyboard or screen-reader navigation from the top of the page, **When** the page is read, **Then** the heading precedes the alert message.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Reviewed finding 3 (Should fix, accessibility) from the [TASK-014](TASK-014-login-session-and-route-guard.md) review; light planning, no options were offered.

## Spec changes
None.

## Implementation record
- **Started:** 2026-12-11
- **Finished:** 2026-12-11
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| `frontend/src/app/pages/UnauthorizedPage.tsx` | Modified | Wrapped the localized `unauthorized.title` in an `<h1 className="text-lg font-semibold">` inside `AlertTitle`, matching `LoginPage` (How step 1) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given an authenticated user opens `/403`, When the page renders, Then the document contains exactly one `<h1>` carrying the localized "not authorized" title | Temporary Vite SSR render of `UnauthorizedPage` in a `StaticRouter`: exactly one `<h1>` whose text equals the localized title (Arabic and English) | Pass |
| 2 | Given the page in Arabic and in English, When it renders, Then the heading text is localized and the message and back link are unchanged | Same SSR render in both locales: heading matched `unauthorized.title`, message and back-link strings were present unchanged | Pass |
| 3 | Given keyboard or screen-reader navigation from the top of the page, When the page is read, Then the heading precedes the alert message | Same SSR render: the `<h1>` markup index is before the message text and `<AlertDescription>` in both locales | Pass |

Commands run: `frontend`: `yarn typecheck` : pass; `yarn lint` : pass; `yarn build` : pass (2688 modules, built in 2.00 s); temporary SSR harness: all checks pass in Arabic and English. `yarn prettier --write src/app/pages/UnauthorizedPage.tsx` : applied; `yarn format:check` still reports a pre-existing issue in `src/shared/components/language-switch.tsx` (untouched by this task).

### Deviations
- No frontend test suite existed when this task started (the Vitest foundations were being added in parallel by [TASK-018](TASK-018-test-foundations-and-auth-smoke.md), In progress), so the regression check used a temporary Vite SSR harness instead of a Vitest test. The harness was removed after the run; no dependencies were added. Adding a test file was also outside this task's `Touches`.

### Follow-ups
- `frontend/src/shared/components/language-switch.tsx` fails `prettier --check` (pre-existing, unrelated to this task).
