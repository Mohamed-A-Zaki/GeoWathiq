# Feature Technical Specification — FEAT-001 Foundation access

- **Status:** Approved — technical owner written approval recorded 2026-12-16
- **Date:** 2026-12-16
- **Feature:** [FEAT-001 Foundation access](../features/FEAT-001-foundation-access.md)
- **Stage approval:** recorded in [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md); Product Design and DS decisions were approved separately on 2026-12-16
- **PRDs:** [PRD-001](../prds/PRD-001-user-roles-and-permissions.md), [PRD-002](../prds/PRD-002-admin-only-account-provisioning.md), [PRD-003](../prds/PRD-003-account-management.md), [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-006](../prds/PRD-006-username-and-authentication.md), [PRD-007](../prds/PRD-007-unauthorized-access-handling.md), [PRD-009](../prds/PRD-009-minimum-one-active-admin.md), [PRD-010](../prds/PRD-010-session-duration.md), [PRD-011](../prds/PRD-011-initial-password-and-reset.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [PRD-047](../prds/PRD-047-account-core-fields-and-edit-reset-separation.md)
- **Related technical decisions:** [TDR-001](../tdrs/TDR-001-typescript.md), [TDR-002](../tdrs/TDR-002-react-vite-spa.md), [TDR-003](../tdrs/TDR-003-tailwind-v4.md), [TDR-004](../tdrs/TDR-004-shadcn-ui.md), [TDR-005](../tdrs/TDR-005-zustand.md), [TDR-006](../tdrs/TDR-006-tanstack-query.md), [TDR-007](../tdrs/TDR-007-nestjs-v12.md), [TDR-009](../tdrs/TDR-009-http-only-cookie-auth.md), [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [TDR-014](../tdrs/TDR-014-stateless-jwt-cookie.md), [TDR-017](../tdrs/TDR-017-local-only-deferred-hosting.md), [TDR-018](../tdrs/TDR-018-password-hashing-argon2id.md), [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md), [TDR-021](../tdrs/TDR-021-lint-format-eslint-prettier.md), [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md), [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md)
- **Architecture and data:** [ARCH-003](../ARCHITECTURE.md#arch-003), [ARCH-025](../ARCHITECTURE.md#arch-025), [ARCH-027](../ARCHITECTURE.md#arch-027), [ARCH-028](../ARCHITECTURE.md#arch-028), [ARCH-029](../ARCHITECTURE.md#arch-029), [ARCH-030](../ARCHITECTURE.md#arch-030), [ARCH-031](../ARCHITECTURE.md#arch-031), [ARCH-032](../ARCHITECTURE.md#arch-032), [ARCH-036](../ARCHITECTURE.md#arch-036), [ARCH-037](../ARCHITECTURE.md#arch-037), [ARCH-039](../ARCHITECTURE.md#arch-039), [ARCH-041](../ARCHITECTURE.md#arch-041), [ARCH-042](../ARCHITECTURE.md#arch-042), [DB-001](../DATABASE.md#db-001), [DB-003](../DATABASE.md#db-003), [DB-004](../DATABASE.md#db-004), [DB-005](../DATABASE.md#db-005), [DB-009](../DATABASE.md#db-009), [DB-016](../DATABASE.md#db-016)
- **Design system:** [framework-mapping.md](../design-system/framework-mapping.md), [components.md](../design-system/components.md), [typoography.md](../design-system/typography.md), [rtl-and-i18n.md](../design-system/rtl-and-i18n.md), [DS-025–DS-031, DS-034, DS-037–DS-039](../design-system/README.md)

## 1. Scope and outcomes

Foundation access delivers the two-role permission model, admin-managed accounts (no email, no forced password change, no hard delete), username/password authentication, expiring sessions, the Arabic-first bilingual responsive shell, and the technical security baseline required by all features ([PRD-001](../prds/PRD-001-user-roles-and-permissions.md) to [PRD-011](../prds/PRD-011-initial-password-and-reset.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [PRD-047](../prds/PRD-047-account-core-fields-and-edit-reset-separation.md)).

## 2. Affected components

### Backend (`backend/`)

| Module/path | Responsibility |
|---|---|
| `backend/src/config/` | Validated environment configuration; no secrets in logs or responses |
| `backend/src/common/` | Global validation pipe, error-envelope filter, request-id/logging middleware, cookie parsing, Origin/Referer CSRF guard, auth/roles guards and decorators (`@Roles('system_admin')`) |
| `backend/src/modules/auth/` | `POST /auth/sign-in`, `POST /auth/sign-out`, `GET /auth/me`; Argon2id verification; JWT sign/verify; sliding idle refresh; per-request account reload |
| `backend/src/modules/users/` | System-Admin account management endpoints and admin-safety service; no delete route |
| `backend/src/database/migrations/` | Enables PostGIS/`pg_trgm` and creates `users`, enums, indexes |
| `backend/src/database/seeds/` | Idempotent first-admin bootstrap seed (deployment env credentials) |
| `backend/src/health/` | Health endpoint without secret exposure |

### Frontend (`frontend/`)

| Path | Responsibility |
|---|---|
| `frontend/src/app/router.tsx`, `frontend/src/app/route-guards.tsx` | Routes under React Router; unauthenticated redirect to `/login`; role-protected routes; `/` dashboard home for both roles |
| `frontend/src/features/auth/` | Sign-in page (username/password, generic error, language switch, no self-registration link/form), session query/mutations, sign-out |
| `frontend/src/features/users/` | System-Admin Accounts list and create/edit/reset/status dialogs |
| `frontend/src/app/layouts/` | Fixed header/sidebar, `<main>`-only scroll, shared page header, language switch; Viewer navigation lacks admin-only entries but backend enforces access |
| `frontend/src/shared/i18n/` | `ar` default and `en` resource files including all validation/error messages; `i18next` setup; language persistence |
| `frontend/src/shared/lib/` | Axios client with `withCredentials`, TanStack Query helpers, validation mirrors, Riyadh date formatter |
| `frontend/src/shared/stores/` | Zustand session display state and UI state only; server state stays in TanStack Query |
| `frontend/src/styles/` | Tailwind v4 `@theme` token mapping and design tokens from the design system |

## 3. Functional design

### 3.1 Roles and authorization

- Exactly two roles: `system_admin` (System Admin — manages assets, asset categories, and accounts; can view everything) and `viewer` (Viewer — read/search assets, map, dashboard; no mutation). Stored as native enum `user_role` ([DB-005](../DATABASE.md#db-005)).
- Backend guards enforce role checks on every endpoint; hiding controls is only a UX aid ([PRD-001](../prds/PRD-001-user-roles-and-permissions.md), [PRD-007](../prds/PRD-007-unauthorized-access-handling.md)).
- A Viewer navigating to an admin route sees a localized not-authorized view while remaining signed in, with navigation back to allowed pages. Unauthenticated access to a protected route redirects to `/login`. Direct backend requests without session return 401; with an inactive account, the session is rejected on the next protected request; with a Viewer role on admin endpoints, 403.
- UI navigation: both roles see Dashboard (`/`), Assets (`/assets`), Map (`/map`); System Admin additionally sees Categories (`/categories`) and Accounts (`/accounts`).

### 3.2 Accounts

- Account fields: `id`, `name` (full name), `username`, `password_hash`, `role`, `status` (`active` | `inactive`), `created_at`, `updated_at` ([DB-016](../DATABASE.md#db-016)). No email column or field, no `must_change_password` column or concept.
- **Create:** System Admin supplies full name, username, role, and initial password; account defaults to `active`. Password stored as Argon2id hash; never returned or logged ([PRD-002](../prds/PRD-002-admin-only-account-provisioning.md), [PRD-011](../prds/PRD-011-initial-password-and-reset.md), [PRD-047](../prds/PRD-047-account-core-fields-and-edit-reset-separation.md)).
- **Edit:** System Admin edits full name, username, role, or status. The edit form has no password field and the PATCH request cannot change the password ([PRD-047](../prds/PRD-047-account-core-fields-and-edit-reset-separation.md), [PRD-003](../prds/PRD-003-account-management.md)).
- **Reset password:** separate explicit action/dialog for another account; sets a new password only, never displays it after save, never logs it, and does not modify any other field. There is no self-service recovery ([PRD-011](../prds/PRD-011-initial-password-and-reset.md)).
- **Enable/disable:** System Admin can disable another account; a disabled account cannot sign in and existing sessions are rejected on the next protected request. Re-enabling sets `active`.
- **Self and last-admin protection:** System Admin cannot disable their own account or change their own role (409 `SELF_ACTION_NOT_ALLOWED`). Any change (disable, role change to Viewer, etc.) that would leave zero active System Admins is rejected with 409 `LAST_ACTIVE_ADMIN`, checked transactionally to avoid concurrent races ([PRD-003](../prds/PRD-003-account-management.md), [PRD-009](../prds/PRD-009-minimum-one-active-admin.md)).
- **Retention:** Accounts are never hard-deleted and no delete route/action exists; creator references use FK `ON DELETE RESTRICT` ([DB-003](../DATABASE.md#db-003)).
- **Username rules:** trimmed 3–50 ASCII `A-Z a-z 0-9 . _ -`, no whitespace; stored as entered; unique via `lower(username)` across all accounts including disabled ([TDR-022](../tdrs/TDR-022-validation-and-input-limits.md), [DB-009](../DATABASE.md#db-009)).
- **List:** shared 10-row pagination; default newest first (`created_at desc`); sortable by full name (`name`) or created date; out-of-range page clamps to the last page ([PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md)).
- **First administrator:** seeded idempotently at setup from deployment-provided environment credentials, hashed with Argon2id, with no forced password change ([DB-004](../DATABASE.md#db-004)); see [DELIVERY-AND-OPERATIONS.md](DELIVERY-AND-OPERATIONS.md).

### 3.3 Authentication and sessions

- Sign-in uses username (case-insensitive lookup) and case-sensitive password. Generic 401 `INVALID_CREDENTIALS` for unknown username, wrong password, or disabled account, revealing no account existence ([PRD-006](../prds/PRD-006-username-and-authentication.md)).
- Session JWT is signed with `JWT_SECRET` and set as an `HttpOnly`, `SameSite=Lax`, `Path=/` cookie (`Secure` when `COOKIE_SECURE=true`). Idle timeout default 30 minutes and absolute lifetime default 8 hours (approved), configurable by env. Sliding refresh re-issues the cookie at most every `SESSION_TOUCH_INTERVAL_SECONDS` without exposing the token to JavaScript. Sign-out clears the cookie. No session table ([TDR-014](../tdrs/TDR-014-stateless-jwt-cookie.md)).
- Every protected request verifies the JWT and reloads the account by id; requires `status = 'active'`; uses the current database role. A disabled account or changed role is effective on the next request even before expiry ([PRD-010](../prds/PRD-010-session-duration.md)).
- CSRF protection: cookie `SameSite=Lax` plus Origin/Referer validation against `ALLOWED_ORIGINS` for every state-changing request; failures return 403 `CSRF_ORIGIN_REJECTED` ([ARCH-037](../ARCHITECTURE.md#arch-037)).
- Password policy: 8–128 characters, case-sensitive, printable characters, never trimmed, no forced rotation or change ([TDR-018](../tdrs/TDR-018-password-hashing-argon2id.md), [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md)).

### 3.4 Bilingual shell and dates

- Arabic is default (`<html lang="ar" dir="rtl">`); English sets `lang="en" dir="ltr"`. The chosen language is saved (browser local storage key `geowathiq.lang`) and applied on reload/sign-in ([PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md)).
- The language switch is available on the sign-in page and inside the authenticated shell. All labels, validation messages, empty/error states, and system-generated labels exist in both `ar` and `en`.
- Layout uses CSS logical properties; only directional icons are mirrored; user-entered text uses the page direction without forced `dir="ltr"`; Latin data such as usernames and asset numbers render correctly with Unicode bidi isolation ([DS-023](../design-system/README.md#ds-023), [DS-031](../design-system/README.md#ds-031)).
- Dates display Gregorian `DD/MM/YYYY` in Asia/Riyadh (UTC+3) with Western digits, using shared formatters; API timestamps remain UTC ISO strings ([PRD-042](../prds/PRD-042-date-display-and-timezone.md), [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md)).
- Responsive desktop and mobile access: fixed header/sidebar and `<main>`-only scroll on desktop; comfortable touch targets (≥44 px for controls, [DS-039](../design-system/README.md#ds-039)); sign-in, account/dialog flows, and shell usable at mobile widths (e.g. 375–390 px) and desktop widths ([PRD-005](../prds/PRD-005-responsive-web-access.md)).

### 3.5 Accounts UI flows

- **Accounts list:** full name, username, role badge, status badge, created date, row actions Edit / Reset password / Enable or Disable. No delete action. Shared range line, numbered page buttons with ellipses, previous/next following reading direction, sorted headers ([PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [DS-037](../design-system/README.md#ds-037)).
- **Create dialog:** full name, username (3–50 ASCII allowed chars hint), role select, initial password (not prefilled; never re-displayed after save). Status is active by default.
- **Edit dialog:** full name, username, role, status; no password field; successful save never resets password. Self edit hides/disables role/status changes with server error fallback.
- **Reset-password dialog:** only new password + confirmation (or single field as designed; never echoed after save); separate action; clears fields when closed.
- **Disable confirmation:** action from list or edit; server validates self/last-admin and displays localized error if blocked.
- **Read-only Viewer behavior:** route guard shows localized not-authorized view; no admin menu entries.

## 4. API contracts

Full cross-cutting rules and DTOs are in [PROJECT-TECHNICAL-SPEC.md](PROJECT-TECHNICAL-SPEC.md#3-api-conventions-and-contracts). Feature endpoints:

| Method and path | Role | Request | Success response | Key errors |
|---|---|---|---|---|
| `POST /api/v1/auth/sign-in` | public | `SignInDto { username, password }` | 200 `{ user }` + cookie | 400 validation, 401 `INVALID_CREDENTIALS`, 403 CSRF, 429 `TOO_MANY_ATTEMPTS` |
| `POST /api/v1/auth/sign-out` | authenticated | none | 204 + cleared cookie | 403 CSRF |
| `GET /api/v1/auth/me` | authenticated | none | 200 `{ id, name, username, role, status }` | 401 |
| `GET /api/v1/users` | System Admin | `page`, `sort=name|created_at`, `order=asc|desc`, `lang=ar|en` | 200 `{ items: AccountResponse[], meta }` | 400, 401, 403 |
| `POST /api/v1/users` | System Admin | `CreateUserDto` | 201 `AccountResponse` | 400 field codes, 409 `USERNAME_TAKEN` |
| `GET /api/v1/users/:id` | System Admin | path UUID | 200 `AccountResponse` | 400, 404 |
| `PATCH /api/v1/users/:id` | System Admin | `UpdateUserDto` (no password) | 200 `AccountResponse` | 400, 404, 409 `USERNAME_TAKEN`, `SELF_ACTION_NOT_ALLOWED`, `LAST_ACTIVE_ADMIN` |
| `POST /api/v1/users/:id/reset-password` | System Admin | `ResetPasswordDto { newPassword }` | 204 | 400, 404, 403 |

`GET /api/v1/users` returns `meta.page` adjusted to the last page when the requested page is beyond the end. Password hash is never part of any response or error.

## 5. Validation and limits

All limits are those in [PROJECT-TECHNICAL-SPEC.md](PROJECT-TECHNICAL-SPEC.md#validation-and-input-limits) and [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md): username 3–50 ASCII pattern and case-insensitive uniqueness; full name trimmed 1–100 code points; password 8–128 printable characters, case-sensitive, never trimmed or echoed. Errors are field-specific codes localized in Arabic and English; backend is authoritative and the frontend mirrors the same constants and messages.

## 6. Verification and completion criteria

Per [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md) (2026-12-27), no automated tests, test files, or test tooling exist or are created; verification uses production builds, type checks, ESLint, Prettier where configured, and concise manual/runtime checks recorded in the task Implementation record:

- **Backend runtime checks:** sign-in success/failure with generic error; disabled account cannot sign in and an existing session is denied on the next request; role change takes effect on the next request; idle expiry, absolute expiry, sliding refresh with `abs` cap, sign-out clears the cookie; CSRF rejects a disallowed origin; password hashing uses Argon2id and never returns or logs plain text/hash; account create/edit/reset separation; duplicate username including disabled/case variants; self-disable/self-role/last-admin protections; no account delete endpoint; pagination/sort/clamp; Viewer 403 on admin endpoints; setup seed idempotence.
- **Frontend manual/runtime checks:** login form and generic error localization; language switch persists and updates `<html lang/dir>`; Arabic/English date formatter; route guards for unauthenticated and Viewer; accounts list/dialogs (no password on edit, reset never displays password, errors localized); responsive shell at mobile/desktop widths and visible keyboard focus.
- **End-to-end manual walkthrough:** System Admin signs in, creates a Viewer account, edits full name without a password change, resets the password in a separate action; the Viewer signs in and is blocked from Accounts with the not-authorized view; a disabled account cannot sign in; Arabic default RTL and English switch; sign-out.
- **Completion criteria:** the runtime/manual checks above pass and are recorded in the task record; build, type-check, lint/format pass; OpenAPI documents auth/users endpoints; no secrets in responses/logs; the shell passes manual accessibility checks (keyboard, focus, zoom, contrast) under [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md).

## 7. Dependencies

- Foundation tasks: backend/frontend platforms, schema, auth, validation (`TASK-001`, `TASK-002`, `TASK-003`, `TASK-004`, `TASK-005`, `TASK-006`, `TASK-007`, `TASK-008`, `TASK-009`, `TASK-010`, `TASK-020`).
- Downstream features depend on [FEAT-001](../features/FEAT-001-foundation-access.md) authentication, roles, shell, and date/locale utilities.
- External: PostgreSQL local instance with PostGIS; Node.js; no external identity provider.

## 8. v1 reuse classification (Reuse / Adjust / Remove / New)

- **Reuse:** role/auth guards, Axios/TanStack Query setup, error envelope, shadcn form/dialog primitives, cookie auth baseline, header/sidebar shell and language switch pattern.
- **Adjust:** accounts screens and API (remove email/forced-change, add status/role rules, edit/reset separation); login form (username not email); seed flow; date formatters/locale defaults; session expiry/re-read behavior.
- **Remove:** email field/column/login by email; forced initial password change; self-registration; account hard delete and any delete UI; role-based landing redirect.
- **New:** separate reset-password action/dialog; self/last-admin protection; account enable/disable; unified localized validation error codes; first-admin seed bootstrap.

## 9. Open items

All technical decisions referenced in this specification are Approved with the Engineering Planning stage (technical owner, 2026-12-16; [approval record](../open-questions/APPROVALS-2026-12-16.md)). Approved defaults: 30-minute idle / 8-hour absolute session, touch interval 300 seconds, Argon2id starting parameters, sign-in throttling (10 failed attempts per 15 minutes), and language storage key `geowathiq.lang`. Product Design and `DS-001` to `DS-039` were approved separately on 2026-12-16, and `DS-040` was approved on 2026-12-18 ([answer](../open-questions/ANSWERS-2026-12-18-visual-parity.md), superseding `DS-011`); password confirmation field presentation follows the approved Product Design and design system. All 27 original tasks' Q1 planning decisions were answered in writing on 2026-12-17 (option A, [answers](../open-questions/ANSWERS-2026-12-17-tasks.md)); [TASK-028](../tasks/TASK-028-vite-dev-api-proxy.md) was answered on 2026-12-18; the seven parity Q1s were answered option A on 2026-12-18 ([owner answer](../open-questions/ANSWERS-2026-12-18-parity-tasks-and-stage.md)). Current task status is tracked in [tasks/README.md](../tasks/README.md). On 2026-12-27 the owner's written directive removed all automated testing ([TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md)); the former test harness [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md) was superseded by [TASK-114](../tasks/TASK-114-remove-all-testing-tooling-and-evidence.md) and verification is build/typecheck/lint/format plus manual/runtime checks.
