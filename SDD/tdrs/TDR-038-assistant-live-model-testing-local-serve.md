# TDR-038: Assistant live-model behavior tests run against the supervised local OpenCode server

- **Status:** Superseded by [TDR-043](TDR-043-assistant-live-model-testing-groq-direct.md)
- **Date:** 2026-12-25
- **Related:** [TDR-020](TDR-020-testing-strategy.md), [TDR-023](TDR-023-quality-matrix-test-execution.md), [TDR-025](TDR-025-assistant-opencode-sdk-embedded-runtime.md), [TDR-033](TDR-033-assistant-live-model-testing.md), [TDR-034](TDR-034-assistant-local-opencode-serve-runtime.md), [TDR-035](TDR-035-assistant-tools-loopback-bridge.md), [TDR-036](TDR-036-assistant-model-provider-env-for-local-serve.md), [TDR-037](TDR-037-assistant-locked-down-agent-local-serve.md), [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-051](../prds/PRD-051-ai-assistant-task-and-question-scope.md), [PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md), [PRD-055](../prds/PRD-055-ai-assistant-reply-language.md), [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md)
- **Sources:** Written choice answers recorded in [ANSWERS-2026-12-25-assistant-local-opencode-runtime.md](../open-questions/ANSWERS-2026-12-25-assistant-local-opencode-runtime.md) (Q1 option B, Q2 option A, Q5 option A) carrying forward the testing choice in [ANSWERS-2026-12-24-ai-assistant-tdrs.md](../open-questions/ANSWERS-2026-12-24-ai-assistant-tdrs.md) (Q9 option B)
- **Supersedes:** [TDR-033](TDR-033-assistant-live-model-testing.md)

## Context
The assistant's behavior tests were approved as live-model tests calling the real configured free model through the embedded OpenCode host, with deterministic tests kept for non-model parts ([TDR-033](TDR-033-assistant-live-model-testing.md)). With the runtime moving to a backend-supervised local `opencode serve` reached through `@opencode/client` ([TDR-034](TDR-034-assistant-local-opencode-serve-runtime.md)), live-model behavior tests exercise that real runtime instead of the embedded SDK. Deterministic tests remain as approved; the testing strategy in [TDR-020](TDR-020-testing-strategy.md) and quality matrix in [TDR-023](TDR-023-quality-matrix-test-execution.md) still apply.

The testing choice itself did not change: the owner selected live free-model behavior tests ([Q9, 2026-12-24 in the original assistant TDR answers](../open-questions/ANSWERS-2026-12-24-ai-assistant-tdrs.md) option B) and on 2026-12-25 selected the local server runtime with backend ownership and full replacement ([ANSWERS-2026-12-25-assistant-local-opencode-runtime.md](../open-questions/ANSWERS-2026-12-25-assistant-local-opencode-runtime.md)).

## Options offered and your choice

### Q9 (2026-12-24): How are the assistant tests written?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Deterministic stub/fake model for automated tests plus an optional manual live smoke test | ✅ | |
| B | Automated tests call the real free model (live model tests) | | ✅ |
| C | Not decided yet | | |

**Outcome:** Approved: option B chosen on 2026-12-24; carried forward unchanged onto the local `opencode serve` runtime by the 2026-12-25 route choices ([TDR-034](TDR-034-assistant-local-opencode-serve-runtime.md)).

## Decision
Automated tests of the assistant's model-driven behavior call the live configured free model through the backend-supervised local `opencode serve` runtime and the real adapter/plugin bridge; deterministic fakes are not the strategy for those behavior tests.

- **Runtime under test:** live-model behavior tests start the backend/assistant with the supervised local server enabled and reach the real child `opencode serve` through `@opencode/client`, with the agent, plugin bridge, and model/credential configuration of [TDR-035](TDR-035-assistant-tools-loopback-bridge.md), [TDR-036](TDR-036-assistant-model-provider-env-for-local-serve.md), and [TDR-037](TDR-037-assistant-locked-down-agent-local-serve.md). Tests read the model and credentials from the same environment configuration as the app. A fake adapter is used only for deterministic tests of non-model behavior.
- **Deterministic tests remain** for the non-model parts: persistence, ownership, rename/delete, pending-action state machine, memory storage/clearing, authorization, endpoint validation, child-process lifecycle/supervision (using a controllable fake/spawn double), bridge token validation, and error mapping (including simulating model failure and server crash). These follow the existing Jest/Supertest and Vitest/RTL setup.
- **Live-model behavior tests** run through the backend against the real configured model and real local server: for example, Arabic vs English reply language, out-of-scope refusal, read tool usage across the loopback bridge, write proposal creation without data mutation, Viewer write refusal, built-in tool denial, and memory use across conversations.
- **Environment dependency:** live-model tests require network access, valid OpenCode credentials, available free-model quota, and a compatible installed `opencode` executable. When the model is unavailable, quota is exhausted (including HTTP 429 `provider.free-limit`), or the local server cannot start, the live-model tests fail rather than silently passing or substituting a fake; the implementation record must state the model used, the dates, the runtime/child version, and the pass/fail evidence.
- **Honest failure record:** with the owner-chosen env API-key credential source ([TDR-036](TDR-036-assistant-model-provider-env-for-local-serve.md)), if live tests fail with 429/quota, the failure is recorded as failed verification (not hidden by changing credential source or skipping the tests) and triggers the revisit path of [TDR-036](TDR-036-assistant-model-provider-env-for-local-serve.md).
- **Flakiness handling:** assertions on model output are outcome-based (e.g., detected language, refusal present, pending action created with the expected operation/target) rather than exact wording; where the model needs retries for non-determinism, the test records the actual attempts and outcome. Tests never bypass authorization or write data outside test fixtures.
- **Test lifecycle:** suites verify child health before behavior checks and tear down the backend/child cleanly so no orphan `opencode serve` process remains after the test run; the loopback bridge endpoint is reachable only for the duration of active tests/turns.
- **E2E:** Playwright covers the UI flows; assistant e2e tests that exercise model replies are also live-model tests against the supervised local server, while UI mechanics (stream rendering, confirm/cancel buttons, memory panel) may be verified against a controlled backend response where the test is about UI behavior.
- **Safety:** live tests use dedicated test data/users and never run against production data; credentials stay in environment configuration and never appear in test output/logs.

## Options considered
### Option B: Live free-model tests (chosen, carried forward)
- Pros: tests the real model's actual behavior with the real local server, plugin bridge, tools, language, confirmation, and refusal; catches prompt/tool-schema/agent-config/bridge problems that a fake would miss; matches the owner's preference to test against the real free model.
- Cons: slower, requires network, credentials, a compatible `opencode` binary, and free quota; non-deterministic outputs make assertions outcome-based and can be flaky; quota exhaustion fails the suite; costs tokens/time on the free tier; spawning/tearing down a child server adds test time and cleanup requirements.

### Option A: Deterministic stub + manual live smoke
- Pros: fast, deterministic, no quota/network/child-process dependency in routine tests; can assert exact model call sequences.
- Cons: does not prove the real free model follows scope/language/tool-call instructions through the local server and plugin bridge; a fake can hide real prompt/tool/bridge failures.
- Why not: the owner chose live-model tests to prove actual assistant behavior.

### Option C: Not decided yet
- Not selected; the owner had already approved option B on 2026-12-24.

## Consequences
- Positive: real confidence that the configured free model works through the supervised local server, locked-down agent, loopback plugin bridge, and DB-backed assistant flows; live failures are visible and recorded honestly.
- Negative / trade-offs we accept: live tests are environment-dependent and can fail due to quota/outage or a missing/incompatible `opencode` executable; they require credentials and a running child process; longer test durations; cleanup must prevent orphan processes; live verification may currently fail if the env API-key path returns 429.
- Follow-ups: add assistant live tests to the backend test scripts/runbook; document required env vars and OpenCode version; keep deterministic tests for state machine/ownership/security/lifecycle/bridge-token logic; record model/runtime/evidence in task implementation records.

## Verification
- The live-model behavior tests run against the configured free model through the real supervised local `opencode serve` child and cover: Arabic reply to Arabic input, English reply to English input, polite refusal of an unrelated question, read query using tools over the bridge, write proposal creation with no data change, Viewer write refusal, built-in tool denial, and memory use across two conversations of the same user.
- Deterministic tests cover the pending-action state machine (double confirm, cancel, supersede, expiry, ownership), conversation ownership/rename/delete, memory view/clear, bridge token rejection cases, child-process supervision/shutdown, and error mapping.
- A test run with the model made unavailable fails the live tests; the simulated-failure test confirms the [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md) error behavior; no fake model is silently substituted, and no orphan child process remains after the run.

## Revisit when
Live-model tests become too slow or flaky for routine runs, free-tier quotas change (including persistent HTTP 429 on the env API-key path), CI runs without OpenCode credentials or an installed `opencode` binary (consider splitting live tests into a separately triggered suite while keeping the live-model decision), or the runtime changes again.
