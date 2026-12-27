# TDR-045: No automated testing; verification through build, type checks, lint, format, and manual checks

- **Status:** Approved
- **Date:** 2026-12-27
- **Related:** [TDR-020](TDR-020-testing-strategy.md) (superseded), [TDR-023](TDR-023-quality-matrix-test-execution.md) (superseded), [TDR-043](TDR-043-assistant-live-model-testing-groq-direct.md) (superseded), [TDR-021](TDR-021-lint-format-eslint-prettier.md), [TDR-017](TDR-017-local-only-deferred-hosting.md), [TDR-040](TDR-040-assistant-groq-direct-openai-compatible-runtime.md), [TDR-041](TDR-041-assistant-in-process-function-calling-tools.md), [TDR-042](TDR-042-assistant-backend-owned-locked-down-agent-groq.md), [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md), [PRD-073](../prds/PRD-073-supported-browsers.md), [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [ARCH-077](../ARCHITECTURE.md#arch-077) to [ARCH-081](../ARCHITECTURE.md#arch-081)
- **Sources:** Owner written directive of 2026-12-27 recorded in [ANSWERS-2026-12-27-remove-all-testing.md](../open-questions/ANSWERS-2026-12-27-remove-all-testing.md)
- **Supersedes:** [TDR-020](TDR-020-testing-strategy.md), [TDR-023](TDR-023-quality-matrix-test-execution.md), [TDR-043](TDR-043-assistant-live-model-testing-groq-direct.md)

## Context
[PRD-040](../prds/PRD-040-performance-and-capacity-targets.md) and [PRD-041](../prds/PRD-041-supported-browsers.md) carried automated performance and cross-browser testing requirements. [TDR-020](TDR-020-testing-strategy.md) selected Vitest + Testing Library for the frontend, Jest + Supertest for the backend, Playwright for browser end-to-end tests in four browsers, and a performance harness with documented conditions. [TDR-023](TDR-023-quality-matrix-test-execution.md) defined a risk-based quality matrix and checkpoint test execution. [TDR-043](TDR-043-assistant-live-model-testing-groq-direct.md) required live-model assistant tests against the direct Groq Cloud runtime. Those decisions produced test suites, fixtures, lockfile dependencies, scripts, configuration files, test evidence, and planning and skill gates across the project. On 2026-12-27 the owner directed in writing that all testing be removed from GeoWathiq end to end, while keeping the runtime application and the product requirements intact and recording the change through the SDD process.

## Options offered and your choice

The owner did not choose among agent-offered options; the written directive of 2026-12-27 fixed the outcome below. The table records that outcome against the available alternatives for traceability.

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Remove all automated testing and test tooling end to end; verify work with production builds, type checks, ESLint, Prettier where configured, and concise manual/runtime checks; keep performance and browser requirements with manual verification | ✅ | ✅ |
| B | Keep only backend unit/API tests and remove the rest | | |
| C | Keep the existing testing strategy and tooling | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A is the recorded result of the owner's written directive of 2026-12-27 ([answers record](../open-questions/ANSWERS-2026-12-27-remove-all-testing.md)).

## Decision
The project has **no automated testing** and keeps no automated test tooling.

- **No automated tests of any kind:** no end-to-end, unit, integration, component, API, backend, database, accessibility, performance-harness, or live-model test suites, test files, fixtures, or evidence.
- **No test tooling:** Playwright, Vitest, Jest, Supertest, Testing Library (`@testing-library/*`), `jsdom`, `axe`/`@axe-core/*`, and any other test-only package, dependency, script, configuration file, environment variable, report, cache, or CI test job are removed and must not be added. The root test-only package is removed; `frontend/` and `backend/` keep only runtime, build, lint, format, type-check, migration, seed, and start scripts and dependencies ([ARCH-077](../ARCHITECTURE.md#arch-077), [ARCH-078](../ARCHITECTURE.md#arch-078)).
- **Placement:** `e2e/`, `backend/test/`, `backend/src/**/*.spec.ts`, `frontend/src/test/`, `frontend/src/**/*.test.ts(x)`, `frontend/vitest.config.ts`, `playwright.config.ts`, `docs/testing/`, and test-only scripts under `backend/scripts/` are removed. No new test folder, test file, or test harness may be added ([ARCH-078](../ARCHITECTURE.md#arch-078)).
- **Verification policy:** work is verified by what can be checked without automated tests:
  - backend: `yarn build` (`nest build`), `yarn typecheck` (`tsc --noEmit`), `yarn lint`, `yarn format:check` as applicable;
  - frontend: `yarn typecheck` (`tsc -b`/`tsc --noEmit`), `yarn lint`, `yarn format:check`, `yarn build` (`tsc -b && vite build`) as applicable;
  - SDD and documentation changes: `sdd_check.py linkify`, `index`, and `check` and Markdown review;
  - manual/runtime checks where feasible: start the apps, exercise the changed flow in the running application, and record the concise observation (environment, dataset, browser version if relevant, cold/warm state for performance) in the task Implementation record.
  - A task moves to `Done` only when its required build/type-check/lint/format/manual checks pass and are recorded; a failed or not-run required check blocks `Done`. There is no test-suite gate and no checkpoint test suite.
- **Performance and browsers:** the 3-second page-load and 2-second search/filter targets and the current stable Chrome, Edge, Firefox, and Safari support remain product requirements, verified by documented manual observation where a change affects them ([PRD-072](../prds/PRD-072-performance-and-capacity-targets.md), [PRD-073](../prds/PRD-073-supported-browsers.md)).
- **Assistant runtime:** the direct Groq Cloud runtime, in-process function-calling tools, and backend-owned locked-down agent of [TDR-040](TDR-040-assistant-groq-direct-openai-compatible-runtime.md), [TDR-041](TDR-041-assistant-in-process-function-calling-tools.md), and [TDR-042](TDR-042-assistant-backend-owned-locked-down-agent-groq.md) are unchanged. There is no live-model test folder, spec file, or separate live test script. When the assistant's model-driven behavior needs verification, it is checked manually against the running backend with the configured model and `GROQ_API_KEY`; missing, blank, or invalid configuration continues to return the unavailable error without crashing the backend and without substituting a fake reply ([PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [ARCH-079](../ARCHITECTURE.md#arch-079) to [ARCH-081](../ARCHITECTURE.md#arch-081)).
- **Keep intact:** runtime behavior, migrations, seeds, demo data, i18n, assets, and all non-testing engineering decisions remain in force. This decision changes verification and the repository's test footprint only.
- **History:** completed tasks, superseded decisions, and old answer records remain in SDD as historical records. They are not rewritten to remove their historical test evidence; active guidance, tooling, and documentation carry the no-testing policy.
- **Process and skills:** `AGENTS.md`, `SDD/PROCESS.md`, the SDD indexes and active planning documents, and the skills under `.agents/skills/` and `.claude/skills/` are updated so planning, implementation, review, and refactoring require no tests and never create tests; verification is recorded through build, type checks, lint, format, and manual checks.
- **No hidden harness:** no temporary or "optional" test runner, smoke-test script, fixture folder, or CI test job is kept or introduced under another name.

## Options considered
### Option A: Remove all automated testing and test tooling (chosen)
- Pros: matches the owner's written directive; removes test maintenance, flaky cross-browser runs, quota-dependent live tests, and extra dependencies; keeps the runtime application and product targets; simplifies planning, implementation, and review gates.
- Cons: regressions rely on build/type checks, lint, review, and manual checks; performance and browser checks are only as consistent as manual observation; future confidence in complex flows is lower without automated regression coverage.

### Option B: Keep only backend unit/API tests
- Pros: keeps some regression protection around backend logic.
- Cons: does not follow the directive to remove testing end to end; keeps Jest/Supertest dependencies, fixtures, test databases, and test gates the owner asked to remove.
- Why not chosen: the directive explicitly removes all backend and unit testing.

### Option C: Keep the existing testing strategy and tooling
- Pros: preserves the existing regression suites and evidence.
- Cons: directly contradicts the owner's written directive of 2026-12-27.
- Why not chosen: the owner decided to remove all testing now.

### Option D: Not decided yet
- Not chosen: leaving the decision open would block removal of test tooling and keep stale testing gates in active specs and skills.

## Consequences
- Positive: one clear verification policy (build, type check, lint, format, manual checks); no test frameworks, test files, test evidence trees, test-only dependencies, or test scripts; simpler repository and lockfiles; no quota/network-dependent test suite; performance and browser requirements remain as manual-observation targets.
- Negative / trade-offs we accept: fewer automated regression safeguards; manual checks depend on the implementer performing and recording them; complex or browser-specific behavior may be checked less exhaustively.
- Removed tooling and artifacts: `e2e/`, `backend/test/`, backend `*.spec.ts`, `frontend/src/test/`, frontend `*.test.ts(x)`, `frontend/vitest.config.ts`, `playwright.config.ts`, root `package.json`/`yarn.lock` (test-only), test-only dependencies and scripts in `frontend/package.json` and `backend/package.json`, test-only TypeScript/ESLint/ignore/env entries, `docs/testing/`, `SDD/engineering-plan/TEST-SPEC.md`, `SDD/engineering-plan/TEST-CONDITIONS.md`, and active test instructions in docs, SDD, and skills.
- Follow-ups: [TASK-114](../tasks/TASK-114-remove-all-testing-tooling-and-evidence.md) removes the test suites, tooling, dependencies, scripts, configurations, evidence, and test-only documentation; [TASK-115](../tasks/TASK-115-apply-no-testing-policy-to-sdd-docs-and-skills.md) applies the no-testing policy to the active SDD records, engineering plan, design-system guidance, documentation, and skills; [TASK-107](../tasks/TASK-107-assistant-pending-action-card-current-state.md) is re-planned to remove test references from its plan.

## Verification
- Repository inspection shows no test folders, test files, test frameworks, test scripts, test-only dependencies, test configuration files, test evidence, or test-only environment variables in the root, `frontend/`, `backend/`, `docs/`, or active SDD guidance and skills.
- `backend`: `yarn build`, `yarn typecheck`, `yarn lint`, and `yarn format:check` pass (or the configured equivalent) after removal.
- `frontend`: `yarn typecheck`, `yarn lint`, `yarn format:check`, and `yarn build` pass (or the configured equivalent) after removal.
- Task Implementation records show the commands run, results, and concise manual/runtime observations where feasible; no record requires an automated test suite or checkpoint.
- Active PRD, TDR, ARCH, engineering-plan, design-system, documentation, and skill guidance contain no requirement to create, run, or maintain tests.
- Historical records may still mention tests; they are clearly superseded or historical and do not gate current work.

## Revisit when
Revisit if the owner decides to reintroduce any automated testing, if a future hosted or CI requirement mandates automated checks, or if manual verification proves insufficient for a critical flow; any such change requires a new recorded owner decision that supersedes this TDR and the related PRD/ARCH rules.

## v1 traceability
Replaces the v1/v2 testing strategy ([TDR-020](TDR-020-testing-strategy.md)), its v2 quality matrix ([TDR-023](TDR-023-quality-matrix-test-execution.md)), and the assistant live-model testing rule ([TDR-043](TDR-043-assistant-live-model-testing-groq-direct.md)); no v1 testing rule remains active.
