# TDR-020: Testing with Vitest, Jest/Supertest, and Playwright

- **Status:** Approved
- **Date:** 2026-12-11
- **Related:** [PRD-001](../prds/PRD-001-user-roles-and-permissions.md), [PRD-007](../prds/PRD-007-unauthorized-access-handling.md), [PRD-028](../prds/PRD-028-nearby-asset-duplicate-warning.md)

## Context
The system enforces role-based access, asset rules, and a geospatial proximity check. Automated tests are needed to catch regressions, especially around permissions and the 50 m duplicate warning.

## Options offered and your choice
Assumed default, confirmed by the user in the summary.

## Decision
- Frontend unit/component tests use Vitest and React Testing Library.
- Backend unit and integration tests use Jest (NestJS default) with Supertest for HTTP-level API tests.
- End-to-end critical flows use Playwright.
- Tests run locally and in CI when CI is added.

## Options considered
### Option A: Vitest + Jest/Supertest + Playwright (chosen)
- Pros: Vitest integrates naturally with Vite; Jest is NestJS's default; Supertest tests real HTTP; Playwright covers browser flows.
- Cons: two unit-test runners (Vitest/Jest) across two apps.
### Option B: Jest everywhere
- Pros: one runner.
- Cons: less natural fit with Vite than Vitest.
- Why not: per-ecosystem defaults are simpler.
### Option C: Minimal/no automated tests
- Pros: less upfront work.
- Cons: high regression risk for permissions and proximity rules.
- Why not: unacceptable for access control and data rules.

## Consequences
- Positive: coverage at unit, API, and browser levels.
- Negative / trade-offs we accept: maintaining test suites and two runners.
- Follow-ups: key scenarios (role denial [PRD-007](../prds/PRD-007-unauthorized-access-handling.md), duplicate warning [PRD-028](../prds/PRD-028-nearby-asset-duplicate-warning.md), login [PRD-006](../prds/PRD-006-login-identifier-and-authentication.md)) must have tests.

## Verification
`vitest run` passes in `frontend/`, `jest` passes in `backend/`, and a Playwright smoke test covers sign-in and asset creation.

## Revisit when
CI or team preference standardizes on a single runner.
