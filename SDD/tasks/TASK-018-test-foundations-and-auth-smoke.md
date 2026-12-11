# TASK-018: Unit, API, and browser test foundations run with a sign-in and role-denial smoke

- **Status:** Done
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-015](TASK-015-app-shell-and-role-navigation.md), [TASK-017](TASK-017-users-frontend.md)
- **Blocked by:** None
- **Sources:** [TDR-020](../tdrs/TDR-020-testing-strategy.md), [ARCH-033](../ARCHITECTURE.md#arch-033)
- **Touches:** `frontend/vitest.config.ts`, `frontend/src/test/`, `backend/test/`, `e2e/`, `frontend/package.json`, `backend/package.json`
- **Thread:** None
- **Issue:** [#22](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/22)

## What
The repository can run frontend unit tests, backend API tests, and Playwright browser tests, with a working sign-in and role-denial smoke.

**Out of scope:** adding tests for every feature (each feature task adds its own) and CI (deferred with hosting).

## Why
[TDR-020](../tdrs/TDR-020-testing-strategy.md) chose Vitest + React Testing Library, Jest + Supertest, and Playwright, and [ARCH-033](../ARCHITECTURE.md#arch-033) fixes where those tests live. Without this task the access-control and data-rule work has no automated safety net.

## How
1. Add Vitest with jsdom, React Testing Library, `@testing-library/jest-dom`, and `@testing-library/user-event` to the frontend; add `vitest.config.ts`, a setup file, and `test`/`test:watch` scripts.
2. Configure Jest and Supertest in the backend for unit and `test/*.e2e-spec.ts` API tests; add `test:e2e` if it is not already wired.
3. Initialize Playwright at the repository root with `e2e/`, a `playwright.config.ts` that runs against the local frontend and backend, and `test:e2e` scripts.
4. Write a Vitest test for the login form's validation and generic error, a Supertest test for login and `/auth/me`, and a Playwright smoke that signs in as the seeded admin, opens the shell, creates a Viewer through the admin API, signs out, signs in as the Viewer, and confirms `/users` is denied while Assets remains available.
5. Document the required local services and seed variables for the browser test; do not commit credentials.

## Acceptance criteria
- **Given** the frontend, **When** `yarn test` runs, **Then** Vitest executes the login test and passes.
- **Given** the backend test database, **When** the Jest/Supertest suite runs, **Then** the login and session tests pass.
- **Given** the seeded admin and a running app, **When** the Playwright smoke runs, **Then** sign-in succeeds and a Viewer is denied the users screen.
- **Given** a failing assertion, **When** each runner is used, **Then** it exits non-zero and reports the failing test.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered.

## Spec changes
None.

## Implementation record

- **Started:** 2026-12-12
- **Finished:** 2026-12-12
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| `frontend/vitest.config.ts` | Created | Vitest + jsdom + React plugin config with the `@` alias (How step 1). |
| `frontend/src/test/setup.ts` | Created | Loads `@testing-library/jest-dom` matchers and cleans up rendered trees. |
| `frontend/src/features/auth/pages/LoginPage.test.tsx` | Created | Login validation, generic-error, and credential-error unit tests (How step 4). |
| `frontend/package.json` | Modified | Added `test`/`test:watch` scripts and the Vitest/Testing Library dev dependencies (How step 1). |
| `frontend/yarn.lock` | Modified | Locked the new test dependencies. |
| `package.json` | Created | Root Playwright package with `test:e2e`/`test:e2e:ui` scripts (How step 3). |
| `yarn.lock` | Created | Locked `@playwright/test`. |
| `playwright.config.ts` | Created | Chromium project, serial worker, and `webServer` entries for the local frontend and backend (How step 3). |
| `e2e/auth-smoke.spec.ts` | Created | Admin sign-in, Viewer creation through the admin API, sign-out, Viewer sign-in, `/users` denial, and Assets availability (How step 4). |
| `e2e/README.md` | Created | Required local services, seed variables, credentials handling, and how to run (How step 5). |
| `e2e/.env.example` | Created | Placeholder-only local overrides; no real credentials. |
| `e2e/.gitignore` | Created | Ignores local `.env` and Playwright artifacts. |
| `.gitignore` | Created | Ignores root `node_modules/`, `dist/`, and Playwright artifacts. |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Frontend `yarn test` runs Vitest and the login test passes. | `cd frontend; yarn test` → `Test Files 1 passed`, `Tests 3 passed` (validation, generic error, credential error). | Pass |
| 2 | Backend Jest/Supertest suite runs and login/session tests pass. | `backend/test/auth.e2e-spec.ts` covers `POST /auth/login` and `GET /auth/me` (10 tests). `cd backend; yarn test` → 15 passed; `yarn test:e2e` → 6 suites / 67 tests passed. | Pass |
| 3 | Playwright smoke signs in as the seeded admin, creates a Viewer, signs out, signs in as the Viewer, and denies `/users` while Assets stays available. | `yarn test:e2e` at the repository root → 1 passed. The test completes the seeded admin's forced change, creates `e2e-viewer-…`, confirms the Users link is hidden, `/users` lands on `/403` with the "Not authorized" heading, and the Viewer's Assets link remains visible and usable. | Pass |
| 4 | A failing assertion makes each runner exit non-zero and report the failing test. | Temporary probes (then removed): Vitest `VITEST_EXIT=1`; Jest `JEST_EXIT=1`; Playwright `PLAYWRIGHT_EXIT=1`; each printed the failing test and assertion. | Pass |

Commands run: `cd frontend; yarn test; yarn lint; yarn typecheck; yarn build; yarn format:check` → all passed. `cd backend; yarn test; yarn test:e2e; yarn seed` → all passed. Root `yarn playwright install chromium` then `yarn test:e2e` → passed.

### Deviations
- The backend Jest/Supertest foundation and the `login` + `/auth/me` API tests already existed from earlier tasks ([TASK-011](TASK-011-backend-authentication-and-password-change.md) and [TASK-040](TASK-040-e2e-suite-isolation.md)). No duplicate backend test was added; the existing suite was run and recorded as the proof for criterion 2.
- The assets page is delivered by [FEAT-002](../features/FEAT-002-asset-registry.md) ([TASK-027](TASK-027-assets-list-page.md)), so the smoke cannot open a real assets screen yet. It proves the Viewer's Assets navigation link stays visible and that using it does not route to `/403`; this satisfies "Assets remains available" for the current app shell.
- The seeded admin still has `must_change_password = true` on a fresh database. The smoke test signs in with `E2E_ADMIN_PASSWORD`, falls back to `SEED_ADMIN_PASSWORD`, completes the forced change once, and then uses `E2E_ADMIN_PASSWORD` on later runs. Admin-created accounts do not force a change ([PRD-035](../prds/PRD-035-forced-initial-password-change.md)), so the Viewer signs in directly.
- Playwright needed a repository-root package, lockfile, and config; these were added even though `Touches` only named `e2e/` and the two app package files.

### Follow-ups
- The first browser run changes the seeded admin password in the local database to `E2E_ADMIN_PASSWORD` (or `${SEED_ADMIN_PASSWORD}-e2e`); `e2e/README.md` documents this. No further action is needed.
- [FEAT-002](../features/FEAT-002-asset-registry.md) should replace the temporary "Assets link only" check in the smoke with a visit to the real assets page when [TASK-027](TASK-027-assets-list-page.md) lands.
