# Owner directive - Remove all testing from GeoWathiq - 2026-12-27

- **Status:** Recorded
- **Date:** 2026-12-27
- **Answered by:** Technical owner (project owner in the OpenCode session), acting for the project on product quality and technical verification
- **Channel:** Project chat (OpenCode session), written directive
- **Related:** [Tasks](../tasks/README.md), [TASK-114](../tasks/TASK-114-remove-all-testing-tooling-and-evidence.md), [TASK-115](../tasks/TASK-115-apply-no-testing-policy-to-sdd-docs-and-skills.md), [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md), [PRD-073](../prds/PRD-073-supported-browsers.md), [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md), [ARCHITECTURE.md](../ARCHITECTURE.md), [PRD-040](../prds/PRD-040-performance-and-capacity-targets.md), [PRD-041](../prds/PRD-041-supported-browsers.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md), [TDR-043](../tdrs/TDR-043-assistant-live-model-testing-groq-direct.md)
- **Baseline:** v2

> This record captures the owner's written directive of 2026-12-27. The directive was given directly as an authorized decision, not as a proposal awaiting approval and not as an agent recommendation.

## Written directive (recorded scope)

The owner directed that **all testing be removed from GeoWathiq end to end**, and that the SDD records, process, documentation, skills, and repository be brought into line with that decision, effective now.

Recorded scope of the directive:

- **No automated testing of any kind:** no end-to-end, unit, integration, component, API, backend, database, accessibility, performance-harness, or live-model test suites.
- **No test tooling or packages:** remove Playwright, Vitest, Jest, Supertest, Testing Library (`@testing-library/*`), `jsdom`, `axe`/`@axe-core/*`, and any other test-only package, dependency, script, configuration, environment variable, fixture, report, cache, or CI test job.
- **Remove test artifacts:** delete `e2e/`, `backend/test/`, `backend/src/**/*.spec.ts`, `frontend/src/test/`, `frontend/src/**/*.test.ts(x)`, root test-only tooling, `docs/testing/`, and test-only instructions in active documentation.
- **Keep the application intact:** runtime behavior, migrations, seeds, demo data, i18n, assets, and the approved stack stay as they are; no runtime feature is removed with the tests.
- **Keep historical records:** completed tasks, superseded decisions, and old answer records stay in SDD as history; superseded decisions are replaced by new decision records rather than rewritten in place.
- **New verification policy:** tasks and records are verified by production builds, type checks, ESLint, Prettier where configured, and concise manual/runtime checks where feasible; there is no automated testing gate and no future task may create or require tests.
- **Update the process and skills:** update `AGENTS.md`, `SDD/PROCESS.md`, the SDD indexes and active planning documents, and the `.agents/skills` and `.claude/skills` guidance so the no-testing policy applies to future planning, implementation, review, and refactoring.
- **Record and trace:** supersede the testing decisions through new PRD/TDR/ARCH records, plan the removal and documentation sync as tasks, sync the GitHub tracker where the tracker covers the changed records, and maintain the measurement log.
- **No commit, push, or deploy** unless the owner asks.

## Consequence

This directive is the written owner answer behind [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md), [PRD-073](../prds/PRD-073-supported-browsers.md), [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md), and architecture rules [ARCH-077](../ARCHITECTURE.md#arch-077) to [ARCH-081](../ARCHITECTURE.md#arch-081), which supersede [PRD-040](../prds/PRD-040-performance-and-capacity-targets.md), [PRD-041](../prds/PRD-041-supported-browsers.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md), [TDR-043](../tdrs/TDR-043-assistant-live-model-testing-groq-direct.md), and architecture rules [ARCH-002](../ARCHITECTURE.md#arch-002), [ARCH-033](../ARCHITECTURE.md#arch-033), [ARCH-062](../ARCHITECTURE.md#arch-062), [ARCH-064](../ARCHITECTURE.md#arch-064), and [ARCH-075](../ARCHITECTURE.md#arch-075). Implementation is tracked by [TASK-114](../tasks/TASK-114-remove-all-testing-tooling-and-evidence.md) and [TASK-115](../tasks/TASK-115-apply-no-testing-policy-to-sdd-docs-and-skills.md).
