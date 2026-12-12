# TASK-049: Browser e2e for sign-in, session, sign-out, and language switching

- **Status:** Done
- **Date:** 2026-12-12
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-048](TASK-048-e2e-shared-support.md)
- **Blocked by:** None
- **Sources:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-006](../prds/PRD-006-login-identifier-and-authentication.md), [PRD-010](../prds/PRD-010-session-persistence-until-logout.md), [PRD-035](../prds/PRD-035-forced-initial-password-change.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [ARCH-033](../ARCHITECTURE.md#arch-033), [DS-018](../design-system/README.md#ds-018)
- **Touches:** `e2e/auth-session.spec.ts`, `e2e/support/locale.ts`
- **Thread:** None
- **Issue:** [#55](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/55)

## What
A browser e2e spec proves a failed sign-in is reported, a valid session survives a reload, sign-out ends access, and the Arabic/English switch applies RTL/LTR and persists.

**Out of scope:** Mutating `must_change_password` in the database or testing the forced-change screen end to end (the shared helper keeps that branch conditional; [TASK-016](TASK-016-forced-password-change-screen.md) covers the screen); role-based denial ([TASK-050](TASK-050-viewer-access-e2e.md)); backend-only auth tests.

## Why
[PRD-006](../prds/PRD-006-login-identifier-and-authentication.md) requires email/password sign-in with a clear failure, [PRD-010](../prds/PRD-010-session-persistence-until-logout.md) keeps the session until sign-out, and [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md) requires Arabic-first RTL with a saved English switch. Today only the backend and Vitest suites cover these rules; the single Playwright smoke does not exercise reload persistence, sign-out, or the direction change.

## How
1. Create `e2e/auth-session.spec.ts`. In `test.beforeEach`, call `useEnglish(page)` from `e2e/support` so accessible names are stable.
2. Test "invalid credentials are reported": go to `/login`, fill `nobody@example.com` and `wrong-password`, click `Sign in`, and expect the `Sign-in failed` heading plus `Invalid credentials. Check your email and password.` while the path stays `/login`.
3. Test "a session survives a reload": call `signInAsAdmin(page)`, expect the `Main navigation` landmark, call `page.reload()`, and expect the same navigation while the path stays `/` and not `/login`.
4. Test "sign-out ends access": sign in, call `signOut(page)`, expect `/login`, then go to `/users` and expect the route guard to return to `/login`.
5. Test "language switching applies and persists": sign in, click the language trigger (`button:has(svg.lucide-languages)`), choose the first radio item (Arabic), and expect `html[lang="ar"]` and `html[dir="rtl"]`. Reload and expect both attributes again. Open the same trigger, choose `English`, and expect `html[lang="en"]` and `html[dir="ltr"]`.
6. Do not write `must_change_password` or reset the admin password. If `signInAsAdmin` reports `'must-change'`, call `completeForcedChangeIfShown` with `adminPassword()`, but never seed that state from this spec.
7. Run `npx playwright test e2e/auth-session.spec.ts` and then `npm run test:e2e`; all specs must pass.

## Acceptance criteria
- **Given** an unknown email or wrong password, **When** the user submits the sign-in form, **Then** the page shows `Sign-in failed` with the invalid-credentials message and stays on `/login`.
- **Given** a valid admin session, **When** the page is reloaded, **Then** the main navigation is still visible and the app does not return to `/login`.
- **Given** a signed-in admin, **When** they sign out and open `/users`, **Then** they are sent back to `/login`.
- **Given** English is active, **When** the user chooses Arabic, **Then** the document root becomes `lang="ar"` and `dir="rtl"` and stays that way after a reload; choosing English restores `lang="en"` and `dir="ltr"`.
- **Given** the local admin does not require a password change, **When** the admin signs in, **Then** the main navigation appears directly and no database mutation is performed by this spec.

## Blockers
- None.

## Open questions
- None.

## Planning decisions

**Q1:** How should the forced initial password change be handled in browser e2e tests?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Keep the forced-change branch conditional; never reset the admin or write `must_change_password` from the browser suite | ✅ | ✅ |
| B | Reset the admin password and set the flag before the suite, then restore it | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen. The suite stays read-only for the local admin and still handles a freshly seeded must-change account through the shared helper.

**Q2:** How should the spec keep English accessible names stable without breaking the language-persistence assertion?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Make `useEnglish` pin only once per browser context, then allow the chosen language to persist across reload | ✅ | ✅ |
| B | Keep the shared helper unchanged and pin English once inside the spec | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen. The shared helper gets a small guard so the initial English pin does not overwrite the language the user selects before a reload.

## Spec changes
None.

## Implementation record

- **Started:** 2026-12-12
- **Finished:** 2026-12-12
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| e2e/auth-session.spec.ts | Created | Four browser tests for invalid sign-in, reload persistence, sign-out, and language/RTL persistence (How steps 1-5) |
| e2e/support/locale.ts | Updated | `useEnglish` now initializes the language once per context, so a reload does not overwrite the language the test selected (Q2 option A) |
| SDD/tasks/TASK-049-auth-session-language-e2e.md | Updated | Status, Touches, Q2 decision, and this record |
| SDD/tasks/README.md | Updated | Task status |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given an unknown email or wrong password, when the form is submitted, then `Sign-in failed` and the invalid-credentials message appear on `/login` | `npm run test:e2e -- e2e/auth-session.spec.ts` -> `invalid credentials are reported` | Pass |
| 2 | Given a valid admin session, when the page reloads, then the main navigation is still visible and the app is not on `/login` | Same command -> `a session survives a reload` | Pass |
| 3 | Given a signed-in admin, when they sign out and open `/users`, then they return to `/login` | Same command -> `sign-out ends access` | Pass |
| 4 | Given English is active, when Arabic is chosen, then `lang="ar"`/`dir="rtl"` persist across reload; choosing English restores `en`/`ltr` | Same command -> `language switching applies and persists` | Pass |
| 5 | Given the local admin does not require a password change, when the admin signs in, then the navigation appears directly and the spec performs no database mutation | Tests 2-4 use `signInAsAdmin` and reached `/` without a forced-change redirect; the spec contains no database writes, password reset, or `must_change_password` mutation | Pass |

Commands run: `node ./node_modules/@playwright/test/cli.js test e2e/auth-session.spec.ts` -> 3 failed because this direct invocation did not load `backend/.env`/`e2e/.env`; `npm run test:e2e -- e2e/auth-session.spec.ts` -> 4 passed; `npm run test:e2e` -> 5 passed (auth-session plus the existing auth smoke).

### Deviations
- The task's How assumed `useEnglish` could pin English before each test and still allow the Arabic choice to survive reload. The original `addInitScript` re-applied English on every navigation, so the user chose Q2 option A: guard the initial pin with `sessionStorage` and widen Touches to `e2e/support/locale.ts`.
- The direct Playwright CLI needed the repository's env-loading wrapper. `npm run test:e2e -- <spec>` is the working equivalent of the task's `npx playwright test ...` in this environment.

### Follow-ups
- None.
