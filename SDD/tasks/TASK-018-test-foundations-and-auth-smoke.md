# TASK-018: Unit, API, and browser test foundations run with a sign-in and role-denial smoke

- **Status:** Ready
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
