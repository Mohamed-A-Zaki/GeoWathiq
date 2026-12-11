# TASK-038: The "not authorized" page exposes a page heading

- **Status:** Ready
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
