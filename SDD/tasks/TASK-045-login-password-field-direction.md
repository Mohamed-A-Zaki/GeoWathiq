# TASK-045: The login password field follows the page direction

- **Status:** Done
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

## Implementation record

- **Started:** 2026-12-11
- **Finished:** 2026-12-11
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| `frontend/src/features/auth/pages/LoginPage.tsx` | Modified | Removed `dir="ltr"` from the password `Input` only, so it inherits the document direction (How step 1); the email `Input` keeps `dir="ltr"` (How step 2); `type`, `autoComplete`, placeholder, validation, ids, and `aria-invalid` are unchanged (How step 3) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given Arabic is active on `/login`, When the page renders, Then the password placeholder is aligned to the inline-start (right) and the email placeholder stays LTR aligned left | Headless Chrome (Playwright-core) against the running Vite server: `html.dir=rtl`; password `dir` attribute `null`, resolved `direction=rtl`, `text-align=start`; email `dir="ltr"`, resolved `direction=ltr`, `text-align=start` | Pass |
| 2 | Given Arabic is active, When the user types a password, Then the masked value renders without direction artifacts and the field keeps its validation and autocomplete behavior | Same harness: filled an Arabic password → `type=password` (masked), value retained intact, `autocomplete=current-password`; submitting an empty form still surfaced inline validation messages | Pass |
| 3 | Given English is active on `/login`, When the page renders, Then both fields are LTR | Same harness with stored language `en`: `html.dir=ltr`; password `dir` attribute `null`, resolved `direction=ltr`; email `dir="ltr"`, resolved `direction=ltr`; `autocomplete=current-password` | Pass |
| 4 | Given the original [TASK-014](TASK-014-login-session-and-route-guard.md) acceptance criteria, When this fix is verified, Then all five still pass | Headless Chrome against the live API: (1) valid admin login routed to `/change-password` and a temporary viewer login routed to `/`; (2) wrong password showed `بيانات الدخول غير صحيحة` on `/login` and protected routes bounced back to `/login`; (3) reload restored the session with no login form; (4) anonymous `/` redirected to `/login`; (5) authenticated `/403` showed `غير مصرح` with the session persisting afterwards | Pass |

Commands run:
- `frontend`: `yarn typecheck` → pass.
- `frontend`: `yarn lint` → pass, no findings.
- `frontend`: `yarn prettier --check "src/features/auth/pages/LoginPage.tsx"` → pass.
- `frontend`: `$env:VITE_API_URL='http://localhost:3000/api/v1'; yarn build` → `tsc -b && vite build` pass (pre-existing 500 kB chunk-size warning only); `frontend/dist` removed afterwards.
- Temporary headless-Chrome harness against the already-running Vite servers (5173/5178) and local API → 17/17 direction checks and 10/10 [TASK-014](TASK-014-login-session-and-route-guard.md) flows passed; the temporary viewer row (`temp-viewer-045@example.com`) was deleted and the harness removed afterwards.
- Note: the full `yarn format:check` run still flags `frontend/src/app/pages/UnauthorizedPage.tsx`, which another thread is editing concurrently and which this task does not touch.

### Deviations
- **Verification setup only:** the `/403` and `/` success branches need a non-must-change account, so a temporary `viewer` row was inserted with the seeded admin's password hash and removed after the run (same approach as [TASK-014](TASK-014-login-session-and-route-guard.md)); no application code was changed for it. The already-running Vite servers were reused instead of starting a second one.

### Follow-ups
- [TASK-018](TASK-018-test-foundations-and-auth-smoke.md) should turn this direction check (and the [TASK-014](TASK-014-login-session-and-route-guard.md) flows) into permanent Playwright tests so the RTL/LTR field behavior is guarded automatically.
- The email-LTR restriction in this task is superseded by [DS-023](../design-system/README.md#ds-023): all editable email inputs now follow the page direction in [TASK-046](TASK-046-email-inputs-page-direction.md), and their placeholder text is localized in [TASK-047](TASK-047-localized-email-placeholder.md).
