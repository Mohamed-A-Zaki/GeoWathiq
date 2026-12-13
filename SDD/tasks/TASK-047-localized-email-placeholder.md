# TASK-047: Localized email placeholder

- **Status:** Done
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-014](TASK-014-login-session-and-route-guard.md), [TASK-017](TASK-017-users-frontend.md)
- **Blocked by:** None
- **Sources:** [PRD-006](../prds/PRD-006-login-identifier-and-authentication.md), [DS-016](../design-system/README.md#ds-016), [DS-023](../design-system/README.md#ds-023) (superseded by [DS-031](../design-system/README.md#ds-031))
- **Touches:** `frontend/src/shared/i18n/locales/ar/auth.json`, `frontend/src/shared/i18n/locales/en/auth.json`, `frontend/src/shared/i18n/locales/ar/common.json`, `frontend/src/shared/i18n/locales/en/common.json`
- **Thread:** None
- **Issue:** [#53](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/53)

## What
Every email field shows the localized "enter email" placeholder instead of an example address.

**Out of scope:** the direction of the inputs ([TASK-046](TASK-046-email-inputs-page-direction.md)), every other placeholder string, and any label, helper text, or validation message.

## Why
[PRD-006](../prds/PRD-006-login-identifier-and-authentication.md) makes email the sign-in identifier and [DS-016](../design-system/README.md#ds-016) treats placeholders as hints, not labels. An example address (`name@example.com`) reads like data rather than an instruction, so the login and account-creation fields should prompt the user in the active language.

## How
1. In `frontend/src/shared/i18n/locales/ar/auth.json`, set `login.emailPlaceholder` to `أدخل البريد الإلكتروني`.
2. In `frontend/src/shared/i18n/locales/en/auth.json`, set `login.emailPlaceholder` to `Enter your email`.
3. In `frontend/src/shared/i18n/locales/ar/common.json`, set `users.fields.emailPlaceholder` to `أدخل البريد الإلكتروني`.
4. In `frontend/src/shared/i18n/locales/en/common.json`, set `users.fields.emailPlaceholder` to `Enter your email`.
5. Keep every key name unchanged, keep the JSON valid, and change no other string.

## Acceptance criteria
- **Given** Arabic is active, **When** the login email field renders, **Then** its placeholder is `أدخل البريد الإلكتروني`.
- **Given** English is active, **When** the login email field renders, **Then** its placeholder is `Enter your email`.
- **Given** Arabic is active, **When** the create-user or edit-user email field renders, **Then** its placeholder is `أدخل البريد الإلكتروني`.
- **Given** English is active, **When** the create-user or edit-user email field renders, **Then** its placeholder is `Enter your email`.
- **Given** the changed locale files, **When** they are parsed, **Then** they are valid JSON and no other string changed.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
**Q1:** Which email placeholders should use the localized "enter email" wording?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | All email placeholders (login + create/edit user dialogs) | ✅ | ✅ |
| B | Only the login placeholder | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen.

## Spec changes
None.

## Implementation record

### Result
Changed only the four email placeholder strings: `login.emailPlaceholder` in `ar/auth.json` and `en/auth.json`, and `users.fields.emailPlaceholder` in `ar/common.json` and `en/common.json`. Arabic now reads `أدخل البريد الإلكتروني`, English `Enter your email`. Every key name, the other strings, and the JSON structure are unchanged.

### Verification
| Check | Result |
| --- | --- |
| All four locale files parse as valid JSON | Pass |
| `git diff` limited to the four placeholder lines, no other string changed | Pass |
| `yarn prettier --check` on the four locale files | Pass |
| `yarn build` (frontend) | Pass |
| Browser — Arabic login email placeholder | Pass |
| Browser — Arabic create-user and edit-user email placeholder | Pass |
| Browser — English login, create-user, and edit-user email placeholder | Pass |
| Browser — Arabic password placeholder unchanged | Pass |
| Browser total | 7/7 checks |

Verification ran against the local backend and a Vite server on the allowed origin (`http://localhost:5173`) using a temporary non-must-change System Admin, which was removed afterwards.

### Follow-ups
None.
