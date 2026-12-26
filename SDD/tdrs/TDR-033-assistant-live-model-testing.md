# TDR-033: Assistant behavior tests call the live free model

- **Status:** Superseded by [TDR-038](TDR-038-assistant-live-model-testing-local-serve.md)
- **Date:** 2026-12-24
- **Related:** [TDR-020](TDR-020-testing-strategy.md), [TDR-023](TDR-023-quality-matrix-test-execution.md), [TDR-026](TDR-026-assistant-model-provider-configuration.md), [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-051](../prds/PRD-051-ai-assistant-task-and-question-scope.md), [PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md), [PRD-055](../prds/PRD-055-ai-assistant-reply-language.md), [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md)
- **Sources:** Written choice answer recorded in [ANSWERS-2026-12-24-ai-assistant-tdrs.md](../open-questions/ANSWERS-2026-12-24-ai-assistant-tdrs.md) (Q9 option B)

## Context
The assistant's behavior (language following, scope refusal, tool selection, proposal summaries) depends on a non-deterministic free model. The existing testing strategy ([TDR-020](TDR-020-testing-strategy.md)) and quality matrix ([TDR-023](TDR-023-quality-matrix-test-execution.md)) use Vitest/RTL, Jest/Supertest, and Playwright. The owner chose that assistant tests use the live free model rather than a deterministic fake model.

## Options offered and your choice
**Question (2026-12-24, Q9):** How are the assistant tests written?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Deterministic stub/fake model for automated tests plus an optional manual live smoke test | ✅ | |
| B | Automated tests call the real free model (live model tests) | | ✅ |
| C | Not decided yet | | |

**Outcome:** Approved: option B chosen on 2026-12-24.

## Decision
Automated tests of the assistant's model-driven behavior call the live configured free model through the embedded OpenCode host; deterministic fakes are not the strategy for those behavior tests.

- **Deterministic tests remain** for the non-model parts: persistence, ownership, rename/delete, pending-action state machine, memory storage/clearing, authorization, endpoint validation, and error mapping (including simulating model failure). These follow the existing Jest/Supertest and Vitest/RTL setup.
- **Live-model behavior tests** run through the backend against the real configured model ([TDR-026](TDR-026-assistant-model-provider-configuration.md)) and the real embedded host: for example, Arabic vs English reply language, out-of-scope refusal, read tool usage, write proposal creation without data mutation, Viewer write refusal, and memory use across conversations. They read OpenCode credentials/model configuration from the environment like the app.
- **Environment dependency:** live-model tests require network access, valid OpenCode credentials, and available free-model quota. When the model is unavailable or quota is exhausted, the live-model tests fail rather than silently passing or substituting a fake; the implementation record must state the model used, the dates, and the pass/fail evidence.
- **Flakiness handling:** assertions on model output are outcome-based (e.g., detected language, refusal present, pending action created with the expected operation/target) rather than exact wording; where the model needs retries for non-determinism, the test records the actual attempts and outcome. Tests never bypass authorization or write data outside test fixtures.
- **E2E:** Playwright covers the UI flows; assistant e2e tests that exercise model replies are also live-model tests, while UI mechanics (stream rendering, confirm/cancel buttons, memory panel) may be verified against a controlled backend response where the test is about UI behavior.
- **Safety:** live tests use dedicated test data/users and never run against production data; credentials stay in environment configuration.

## Options considered
### Option A: Deterministic stub + manual live smoke
- Pros: Fast, deterministic, no quota/network dependency in CI; can assert exact model call sequences.
- Cons: Does not prove the real free model follows scope/language/tool-call instructions; a fake can hide real prompt/tool failures.

### Option B: Live free-model tests (chosen)
- Pros: Tests the real model's actual behavior with tools, language, confirmation, and refusal; catches prompt/tool-schema problems that a fake would miss; matches the owner's preference to test against the real free model.
- Cons: Slower, requires network, credentials, and free quota; non-deterministic outputs make assertions outcome-based and can be flaky; quota exhaustion fails the suite; costs tokens/time on the free tier.

## Consequences
- Positive: Real confidence that the configured free model works with the assistant agent, tools, and instructions.
- Negative / trade-offs we accept: Live tests are environment-dependent and can fail due to quota/outage (which also reflects the [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md) unavailable behavior); they require credentials in the test environment; longer test durations.
- Follow-ups: Add the assistant live test suites to the backend test scripts/runbook; document required env vars; keep deterministic tests for state machine/ownership/security logic; record model and evidence in task implementation records.

## Verification
- The live-model behavior tests run against the configured free model and cover: Arabic reply to Arabic input, English reply to English input, polite refusal of an unrelated question, read query using tools, write proposal creation with no data change, Viewer write refusal, and memory use across two conversations of the same user.
- Deterministic tests cover the pending-action state machine (double confirm, cancel, supersede, expiry, ownership), conversation ownership/rename/delete, memory view/clear, and error mapping.
- A test run with the model made unavailable fails the live tests and the simulated-failure test confirms the [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md) error behavior; no fake model is silently substituted.

## Revisit when
Live-model tests become too slow or flaky for routine runs, free-tier quotas change, or CI runs without OpenCode credentials (consider splitting live tests into a separately triggered suite while keeping the live-model decision).
