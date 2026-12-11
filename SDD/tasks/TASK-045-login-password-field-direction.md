# TASK-045: The login password field follows the page direction

- **Status:** Ready
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Fix
- **Depends on:** [TASK-014](TASK-014-login-session-and-route-guard.md)
- **Blocked by:** None
- **Sources:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [DS-016](../design-system/README.md#ds-016), [DS-018](../design-system/README.md#ds-018)
- **Touches:** `frontend/src/features/auth/pages/LoginPage.tsx`
- **Thread:** None
- **Issue:** [#49](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/49)

## What
The login password field follows the document direction so its Arabic placeholder aligns to the start edge, while the email field stays LTR.

**Out of scope:** changing the login layout, the email field's LTR direction, validation rules, or the invalid-credentials behavior.

## Why
[DS-018](../design-system/README.md#ds-018) keeps emails LTR but requires placeholder text to follow the field's direction, and [DS-016](../design-system/README.md#ds-016) says input text alignment follows `dir`. `frontend/src/features/auth/pages/LoginPage.tsx` forces `dir="ltr"` on both fields, so the Arabic password placeholder `أدخل كلمة المرور` renders left-aligned under a right-aligned label. Found in the bug triage of the `/login` screen built by [TASK-014](TASK-014-login-session-and-route-guard.md).

## How
1. In `frontend/src/features/auth/pages/LoginPage.tsx`, remove `dir="ltr"` from the password `Input` only, so it inherits the document direction.
2. Keep `dir="ltr"` on the email `Input` ([DS-018](../design-system/README.md#ds-018) keeps emails LTR).
3. Keep `type="password"`, `autoComplete="current-password"`, the placeholder, validation, field ids, and `aria-invalid` behavior unchanged.

## Acceptance criteria
- **Given** Arabic is active on `/login`, **When** the page renders, **Then** the password placeholder is aligned to the right (inline-start) and the email placeholder stays LTR with its text aligned left.
- **Given** Arabic is active, **When** the user types a password, **Then** the masked value renders with no direction artifacts and the field keeps its validation and autocomplete behavior.
- **Given** English is active on `/login`, **When** the page renders, **Then** both fields are LTR.
- **Given** the original [TASK-014](TASK-014-login-session-and-route-guard.md) acceptance criteria, **When** this fix is verified, **Then** all five still pass.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Reviewed bug-triage finding 3 (direction defect, implementation) on the `/login` screen; light planning, no options were offered. The password field does not hold LTR-only content, so [DS-018](../design-system/README.md#ds-018) applies to its placeholder; the email field stays LTR.

## Spec changes
None.
