# TDR-023: Quality matrix for risk-based test execution and checkpoints

- **Status:** Superseded by [TDR-045](TDR-045-no-automated-testing-policy.md)
- **Date:** 2026-12-16
- **Updated:** 2026-12-27 (superseded by [TDR-045](TDR-045-no-automated-testing-policy.md) per the owner's written directive to remove all testing; kept for traceability)
- **Related:** [TDR-020](TDR-020-testing-strategy.md), [TDR-021](TDR-021-lint-format-eslint-prettier.md), [TDR-017](TDR-017-local-only-deferred-hosting.md), [PRD-039](../prds/PRD-039-first-release-scope-and-exclusions.md), [PRD-040](../prds/PRD-040-performance-and-capacity-targets.md), [PRD-041](../prds/PRD-041-supported-browsers.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md)

## Context
The approved testing decisions in [TDR-020](TDR-020-testing-strategy.md) and [TDR-021](TDR-021-lint-format-eslint-prettier.md) fix the tools and test layers: Vitest + Testing Library for frontend, Jest + ts-jest + Supertest for backend/API and database integration, Playwright for cross-browser E2E, plus performance, accessibility, lint, and format checks. The engineering plan requires every task to pass type-check, lint/format, and relevant tests, and the project runs on a local trial environment without CI ([TDR-017](TDR-017-local-only-deferred-hosting.md)). Running the whole application and every suite on each small edit wastes time and slows feedback. The technical owner asked for a quality matrix that chooses which checks run at the right time and scope. The answers were recorded on 2026-12-16 (TQ-013 to TQ-015).

## Options offered and your choice

**Question (TQ-013, 2026-12-16):** What does the quality matrix decide?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Risk-based checks by change type: a matrix mapping change scope (specs/docs, copy/style, frontend behavior, backend/API, schema/data, cross-cutting) to the minimum checks during editing, at task close, and at checkpoints | ✅ | ✅ |
| B | Document each feature/component's test layers without changing when checks run; every task still runs its relevant tests | | |
| C | One consolidated all-checks gate applied to every task or commit without change-type tiers | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-16 (see [ANSWERS-2026-12-16-additions.md](../open-questions/ANSWERS-2026-12-16-additions.md)).

**Question (TQ-014, 2026-12-16):** When does the full application suite run?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Only at defined checkpoints: feature completion or wave boundary and before trial delivery/acceptance, not on every edit or routine task | ✅ | ✅ |
| B | At the end of every task | | |
| C | On every edit or commit in the affected area | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-16 (see [ANSWERS-2026-12-16-additions.md](../open-questions/ANSWERS-2026-12-16-additions.md)).

**Question (TQ-015, 2026-12-16):** What runs for a simple edit (copy or styling)?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Narrowest relevant check only: e.g. UI-only → affected component test + type-check/lint; specs/docs → no app tests | ✅ | ✅ |
| B | Fixed quick check (type-check + lint) on every edit; relevant tests at task close | | |
| C | No checks while editing; all required checks at task close | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-16 (see [ANSWERS-2026-12-16-additions.md](../open-questions/ANSWERS-2026-12-16-additions.md)).

## Decision
Approved: use a **quality matrix** that maps the scope of a change to the minimum checks at each execution moment, while keeping the approved tools and layers of [TDR-020](TDR-020-testing-strategy.md) and [TDR-021](TDR-021-lint-format-eslint-prettier.md) unchanged.

| Change scope | During editing (narrowest check) | Before the task moves to `Done` | At a checkpoint (feature complete, wave boundary, pre-delivery) |
|---|---|---|---|
| Specs/docs only (`SDD/`, docs, README) | Link and structure check (`sdd_check.py check`) and Markdown review; no application tests | Same | Same as task close; no application tests |
| Copy, translation, or styling only (no logic) | Affected component test where one exists, plus type-check and lint on touched files | Affected frontend unit/component tests, type-check, and lint | Cross-browser E2E and accessibility checks |
| Frontend behavior | Affected Vitest + Testing Library tests, type-check, and lint | Affected frontend unit/component tests (full frontend unit suite when shared code changed), type-check, and lint | Cross-browser E2E and accessibility checks |
| Backend/API behavior without schema change | Affected Jest/ts-jest/Supertest unit/API tests, type-check, and lint | Affected backend unit/API tests, plus PostgreSQL/PostGIS integration tests when data access changed; type-check and lint | Relevant E2E flows and performance measurement when the page-load, search, or filter path is touched |
| Schema, migration, or data-access change | Affected Jest database integration tests against local PostgreSQL/PostGIS, type-check, and lint | Affected backend unit/API and database integration tests, type-check, and lint | Cross-browser E2E and performance measurement |
| Cross-cutting change (auth, security, validation, shared contracts) | Affected tests in every touched layer, type-check, and lint | Relevant unit/API/integration suites for every touched layer, type-check, and lint | Cross-browser E2E, accessibility, and performance checks |

Rules that apply with the matrix:

- **One row per change:** classify a change by the highest scope it touches; when it touches more than one scope, the highest (most demanding) row applies.
- **During editing:** run only the narrowest check for the touched scope. Do not start the full application suites or unrelated test layers on a simple edit.
- **Task gate:** before a task moves to `Done`, strict type-check, lint/format check, and the affected tests required by its row must pass and be recorded against its acceptance criteria. A failed or not-run required check blocks `Done`. If the change turns out to require a spec change, the task stops and goes back to the owning step.
- **Checkpoints:** the full application suites — cross-browser E2E in Chromium, Firefox, WebKit (Safari mapping), and Edge where available, accessibility checks, and performance measurement per [TDR-020](TDR-020-testing-strategy.md) and the test conditions — run only at defined checkpoints: feature completion or wave boundary, and before trial delivery/acceptance. They do not run on every edit or every routine task.
- **Evidence:** task records list the matrix row, changed scope, and checks run with pass/fail results; checkpoint evidence follows the environment, dataset, cold/warm, and raw-measurement rules already fixed for [TDR-020](TDR-020-testing-strategy.md).

## Options considered
### Option A: Risk-based checks by change type (chosen)
- Pros: Matches the owner's direction; fast feedback for small edits; avoids running the whole application on every change; concentrates expensive cross-browser, accessibility, and performance suites at meaningful checkpoints while keeping the task-level gate.
- Cons: Each change must be classified; a misclassified change could skip a layer — mitigated by the highest-scope rule and the full suites at checkpoints.

### Option B: Document each feature/component's test layers without changing when checks run
- Pros: Simple and familiar; no classification needed.
- Cons: Keeps the heavy practice of running every required layer per task, which the owner explicitly wants to avoid on simple edits.

### Option C: One consolidated all-checks gate applied to every task or commit
- Pros: Maximum uniformity; nothing can slip through a tier.
- Cons: Slowest feedback loop and highest local resource use; contradicts the owner's direction and is impractical on a local trial environment without CI.

### Option D: Not decided yet
- Not chosen: leaving the execution timing open would block the task gate and test harness planning.

## Consequences
- Positive: simple edits run only the narrowest meaningful check; task completion still verifies the touched layer; expensive full suites run at predictable checkpoints.
- Negative / trade-offs we accept: changes must be classified against the matrix; the task plan and engineering test conditions must reference the matrix so "relevant tests" has one clear meaning.
- Follow-ups: update the affected engineering-plan test conditions and the affected tasks (task gate, checkpoint responsibilities, and [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md)'s full harness at checkpoints) through their owning steps; task close still requires recorded passing checks.

## Verification
- For a representative edit in each row, the recorded run shows only the row's editing-time check (for example, a docs-only change runs `sdd_check.py check` with no application tests).
- For a completed task, the record shows passing strict type-check, lint/format, and the affected layer tests; a failed or missing required check prevents `Done`.
- A checkpoint run executes the full cross-browser E2E, accessibility, and performance suites and records evidence per [TDR-020](TDR-020-testing-strategy.md) and the test conditions.
- A change that touches multiple scopes follows the highest row, and the matrix rule is visible in the task gate and engineering test conditions.

## Revisit when
Revisit if the project adopts CI infrastructure with automatic change-based selection, if the matrix misses regressions or slows delivery, if the test layers or tools change, or when the trial moves to a hosted environment.

## v1 traceability
New v2 TDR complementing [TDR-020](TDR-020-testing-strategy.md); v1 had no change-scope-based test execution policy.
