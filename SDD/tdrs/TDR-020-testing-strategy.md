# TDR-020: Testing with Vitest, Jest/Supertest, Playwright, and documented performance conditions

- **Status:** Superseded by [TDR-045](TDR-045-no-automated-testing-policy.md)
- **Date:** 2026-12-16
- **Updated:** 2026-12-27 (superseded by [TDR-045](TDR-045-no-automated-testing-policy.md) per the owner's written directive to remove all testing; kept for traceability)
- **Related:** [PRD-040](../prds/PRD-040-performance-and-capacity-targets.md), [PRD-041](../prds/PRD-041-supported-browsers.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [PRD-039](../prds/PRD-039-first-release-scope-and-exclusions.md)

## Context
Acceptance requires a runnable application, actual tests, results and evidence, demo, review, and final approval. The v1 repository already includes unit/component tests, API tests, and Playwright end-to-end tests, but performance and cross-browser conditions were not defined.

## Options offered and your choice

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Keep Vitest + Testing Library (frontend), Jest/ts-jest + Supertest (backend), Playwright (browser E2E), plus documented performance test harness and conditions | ✅ | ✅ |
| B | Unit tests only |  | |
| C | Replace with a new test framework |  | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner on 2026-12-16 (written direction in the OpenCode session; see [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md)).

## Decision
Approved: Keep Vitest and Testing Library for frontend unit/component tests, Jest + Supertest for backend/API tests (including PostGIS integration against a test database where possible), and Playwright for end-to-end flows in Chromium, Firefox, and WebKit (with a documented mapping for Safari) and Chromium/Edge where available. Every task requires passing type-check, lint, relevant unit/API/E2E tests. Performance acceptance uses a documented harness and conditions: local trial environment hardware/CPU/RAM/disk, PostgreSQL with PostGIS and seeded data at the initial volume (50 accounts, 10,000 non-deleted assets across seeded categories/statuses), network as local loopback and a documented remote-like throttle if used, cold vs warm cache states clearly labeled, repeated runs reporting median and 95th percentile. Page load target is ≤3 seconds; search/filter target is ≤2 seconds; results include environment, commit, dataset, method, and raw measurements as evidence. Accessibility/zoom and supported-browser checks are recorded with evidence.

## Options considered
### Option A: Keep Vitest + Testing Library (frontend), Jest/ts-jest + Supertest (backend), Playwright (browser E2E), plus documented performance test harness and conditions (recommended)
- Pros: Reuses existing v1 test setup; covers API, UI, and real browser flows; measurable acceptance evidence; supports task-level verification.
- Cons: Maintaining E2E and PostGIS test fixtures takes effort and test runtime.
### Option B: Unit tests only
- Pros: Fast.
- Cons: Does not verify user flows, browser behavior, or performance targets; insufficient for acceptance.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option C: Replace with a new test framework
- Pros: Fresh tooling.
- Cons: Unnecessary migration and rewrites healthy tests.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option D: Not decided yet
- Not chosen: leaving the decision open would block any task relying on this TDR.

## Consequences
Positive: objective acceptance evidence and regression protection. Negative: slower CI/test runs and test-data management. Follow-ups: [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md) implements the harness and records measurements; test plan in PROJECT-TECHNICAL-SPEC.

## Verification
Unit/API/E2E suites pass and produce recorded evidence; the performance test runs at the documented conditions and records page-load ≤3 s and search/filter ≤2 s; supported browser matrix is documented with versions at test time.

## Revisit when
Revisit if the project adopts CI infrastructure, or if performance targets need test environment other than local trial.

## v1 traceability
v1 TDR-020; Reuse and add documented performance conditions and browser matrix.
