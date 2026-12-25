# TASK-081: Add the backend live-model assistant test suite

- **Status:** Blocked
- **Date:** 2026-12-24
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Build
- **Depends on:** [TASK-060](TASK-060-assistant-schema-migration-and-entities.md), [TASK-061](TASK-061-assistant-config-and-env.md), [TASK-062](TASK-062-assistant-opencode-host-adapter.md), [TASK-063](TASK-063-assistant-locked-down-agent-definition.md), [TASK-064](TASK-064-assistant-memory-service-and-api.md), [TASK-065](TASK-065-assistant-memory-tools.md), [TASK-066](TASK-066-assistant-conversations-service-and-api.md), [TASK-067](TASK-067-assistant-pending-actions-lifecycle.md), [TASK-068](TASK-068-assistant-pending-actions-confirm-cancel.md), [TASK-069](TASK-069-assistant-read-tools.md), [TASK-070](TASK-070-assistant-write-proposal-tools.md), [TASK-071](TASK-071-assistant-tool-bridge.md), [TASK-072](TASK-072-assistant-turn-orchestration.md), [TASK-073](TASK-073-assistant-sse-messages-endpoint.md)
- **Blocked by:** The embedded OpenCode host wiring is incomplete: `OpenCodeHostAdapter.createHost()` passes only model and API key (no locked-down `assistant` agent definition/instructions and no GeoWathiq tool plugin), `prompt()` forwards tool names only as metadata and drops handlers, and `rebuildSession()` passes the transcript only as metadata. A Fix task owned through `task-planner` (outside TASK-081's Touches) must wire the agent/tools/transcript to the real host before the live tests can pass.
- **Sources:** [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-051](../prds/PRD-051-ai-assistant-task-and-question-scope.md), [PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md), [PRD-053](../prds/PRD-053-ai-assistant-per-user-chats-page.md), [PRD-054](../prds/PRD-054-ai-assistant-shared-memory.md), [PRD-055](../prds/PRD-055-ai-assistant-reply-language.md), [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [PRD-058](../prds/PRD-058-ai-assistant-action-logging-in-technical-logs.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [TDR-025](../tdrs/TDR-025-assistant-opencode-sdk-embedded-runtime.md), [TDR-026](../tdrs/TDR-026-assistant-model-provider-configuration.md), [TDR-033](../tdrs/TDR-033-assistant-live-model-testing.md), [ARCH-062](../ARCHITECTURE.md#arch-062), [ARCH-063](../ARCHITECTURE.md#arch-063)
- **Touches:** backend/test/assistant-live/, backend/test/assistant-live/jest-live.json, backend/package.json, backend/tsconfig.json
- **Thread:** None
- **Issue:** [#189](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/189)

## What

Add a separate Jest configuration and `test:assistant:live` script with `backend/test/assistant-live/*.live-spec.ts` tests that exercise the real free OpenCode model end to end through the assistant backend endpoints, excluded from the default test run and failing (never skipping or faking) when the model, credentials, network, or quota are unavailable.

**Out of scope:** Deterministic unit/integration tests (colocated and in `backend/test/assistant/` under the existing tasks); Playwright browser tests ([TASK-082](TASK-082-assistant-e2e-ui-mechanics.md)); making the live suite part of CI or the default `yarn test`/`yarn test:e2e` run; using production data or real user accounts; changing the model/provider default or adding a paid model.

## Why

[TDR-033](../tdrs/TDR-033-assistant-live-model-testing.md) and [ARCH-062](../ARCHITECTURE.md#arch-062) require live-model behavior tests in `backend/test/assistant-live/` as `*.live-spec.ts` under a separate Jest config/script excluded from the default test run, with deterministic tests staying in the existing suites. Planning Q6 kept the task `Ready` with documented runtime prerequisites and required fail-not-skip behavior with non-production data.

## How

1. Add `backend/test/assistant-live/jest-live.json` following the existing per-feature Jest e2e config pattern (`env.setup.ts`/setup files as needed, `rootDir` relative to backend, `testMatch: ["**/*.live-spec.ts"]`, run in band, test timeout large enough for real model turns). Add `backend/package.json` script `"test:assistant:live"` (for example `yarn build && node --env-file-if-exists=.env --experimental-vm-modules ./node_modules/jest/bin/jest.js --config ./test/assistant-live/jest-live.json --runInBand`) and make sure the default Jest config/testRegex (`.*\.spec\.ts$`) excludes `*.live-spec.ts` and any path under `test/assistant-live/` (add `testPathIgnorePatterns` if needed).
2. Add a live-test setup/helper under `backend/test/assistant-live/` that reads the assistant configuration from the same backend environment (`ASSISTANT_MODEL`, `ASSISTANT_API_KEY`) through the app config, boots the real backend/Nest app and real embedded OpenCode host (one host per suite to avoid repeated startup), creates dedicated non-production test users/data (clearly named test accounts with cleanup in `afterAll`) in the local test database, and guarantees tests never touch production data. If `ASSISTANT_API_KEY` is missing, the model is unreachable, or quota/auth fails, throw a clear test failure (no `describe.skip`, `it.skip`, fake adapter, or mock model).
3. Implement `*.live-spec.ts` files grouped by behavior, with assertions on both model output behavior and backend state:
   - data questions ([PRD-051](../prds/PRD-051-ai-assistant-task-and-question-scope.md)): Arabic and English questions about seeded test assets/categories/dashboard counts return answers grounded in the test data through the read tools; zero-result questions do not invent data; out-of-scope/general questions are politely refused;
   - write confirmation ([PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md)): a write request yields a `proposal` event/pending action and zero business-data change until the confirm endpoint is called; confirming executes through the existing services and reports the actual result; cancelling changes nothing; changing the request supersedes the earlier proposal;
   - permissions ([PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md)): a Viewer write request is refused with no pending action/data change; Viewer reads work; a user asking about another user's data or conversation cannot access it;
   - chats ([PRD-053](../prds/PRD-053-ai-assistant-per-user-chats-page.md)): first-message create makes one conversation with derived title and persists user/assistant messages; later message continues the same conversation; rename and delete work; a lost-session rebuild still answers with transcript context;
   - memory ([PRD-054](../prds/PRD-054-ai-assistant-shared-memory.md)): asking the assistant to remember a durable preference updates memory, a later conversation uses it, asking to forget or clearing memory removes it, and secret-like input is not stored;
   - reply language ([PRD-055](../prds/PRD-055-ai-assistant-reply-language.md)): an Arabic message yields an Arabic reply and an English message yields an English reply regardless of UI locale/role; language is based on the user message;
   - failures/logging ([PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [PRD-058](../prds/PRD-058-ai-assistant-action-logging-in-technical-logs.md)): a forced model failure path (if testable without violating no-fake rule, otherwise validate the unavailable envelope with an invalid key in a separate deterministic test, not here) produces the safe error and no fabricated reply/auto-retry; a confirmed execution emits the assistant-marker structured log entry.
4. Make tests deterministic against the live model where possible: assert structural outcomes (pending action created/executed, data changed only after confirm, language of reply detected by script/character ratio with sensible thresholds, stored memory content, SSE event sequence terminating in `done`) rather than exact prose, and allow bounded retries only at the test-runner level? No: no automatic retry inside the app; a flaky model reply should fail the test clearly rather than be masked.
5. Document in `backend/test/assistant-live/README.md` (or the runbook updated in [TASK-061](TASK-061-assistant-config-and-env.md)) the runtime prerequisites: valid `ASSISTANT_API_KEY` for the configured free model, network access, available free-model quota, local PostgreSQL with migrations for a dedicated non-production/test database, and how to run `yarn --cwd backend test:assistant:live`; state that it is excluded from default tests and fails on unavailability.
6. Run the new live suite with valid local credentials/data if available and record the result honestly (if credentials/quota are unavailable in the planning environment, the task implementation must still deliver runnable tests and record the actual run outcome); run backend type check, lint on changed files, and format check; confirm `yarn --cwd backend test` does not pick up any `*.live-spec.ts`; run `sdd_check.py linkify` and `check` after recording the result.

## Acceptance criteria

- **Given** `backend/test/assistant-live/` and `backend/package.json`, **When** `yarn --cwd backend test:assistant:live` runs, **Then** Jest uses the separate live config, matches only `*.live-spec.ts`, runs in band, and boots the real embedded OpenCode host with the configured free model and key from backend config.
- **Given** `ASSISTANT_API_KEY` is missing, the model is unreachable, or quota/auth fails, **When** the live suite runs, **Then** tests fail with a clear error and never skip, mock, or fake model responses.
- **Given** the default backend test command (`yarn --cwd backend test`), **When** it runs, **Then** no live-model spec is discovered or executed.
- **Given** valid runtime prerequisites and test data, **When** the live suite runs, **Then** it verifies real-model data questions (Arabic and English, grounded in data, out-of-scope refusal), write proposals with no data change until confirmation, confirm/cancel/supersede behavior, Viewer write refusal and user isolation, conversation creation/persistence/rename/delete, shared memory remember/forget/clear with secret rejection, reply-language following the message language, and structured assistant-marker logging for confirmed executions.
- **Given** the live suite creates test users/conversations/assets, **When** it finishes (pass or fail), **Then** cleanup runs and no production-like or unrelated data is touched.
- **Given** the live-test documentation, **When** a technical owner reads it, **Then** prerequisites (key, network, free-model quota, non-production test database and migrations), run command, exclusions, and fail-not-skip behavior are clear.
- **Given** backend type check, lint on changed files, format check, and the default backend test exclusion check, **When** they run, **Then** all pass; the live suite's actual run result is recorded as evidence if prerequisites were available.

## Blockers

Production host wiring is incomplete (found in pre-flight on 2026-12-25; routing to `task-planner` for a Fix task):

- `backend/src/modules/assistant/opencode/opencode-host.adapter.ts` calls `OpenCode.create({ config: { content } })` with only `model` and `providers.opencode.settings.apiKey`; it registers no locked-down `assistant` agent definition/instructions ([TDR-032](../tdrs/TDR-032-assistant-locked-down-agent-configuration.md)) and no GeoWathiq tool plugin ([TDR-027](../tdrs/TDR-027-assistant-tools-in-process-handlers.md)).
- `prompt()` accepts `input.tools` but forwards only their names inside `metadata.geoWathiq.toolNames`; the in-process handlers never reach the host, so the real model cannot call read/write-proposal/memory tools.
- `rebuildSession()` sends the stored transcript only as `metadata.geoWathiq.transcript`; a rebuilt host session is not seeded with that transcript, so conversation context is lost to the real model.
- Runtime prerequisite still needed to execute the suite once wiring is fixed: valid `ASSISTANT_API_KEY` (currently absent from `backend/.env`), network, free-model quota, and a dedicated non-production test database. Per planning Q6 these runtime prerequisites are not a planning blocker.

## Open questions

None

## Planning decisions

**Q6:** Should the live-model test task be `Ready` even though it needs a real model key/quota/network, and how should it behave when the model is unavailable?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | `Ready` with documented runtime prerequisites (key, quota, network, non-production test data); tests read backend env config and fail (no skip/fake) when the model/quota is unavailable; never run against production data (Recommended) | ✅ | ✅ |
| B | Mark the task `Blocked` until credentials are provisioned in CI | | |
| C | Skip live tests when credentials are missing | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner on 2026-12-24 (chat).

## Spec changes

None

## Implementation record

- **Started:** 2026-12-25
- **Finished:** Not finished
- **Result:** Blocked (missing production wiring of the locked-down assistant agent, in-process tools, and rebuilt transcript into the real embedded OpenCode host; owner chose on 2026-12-25 to route a Fix task through `task-planner` before implementing TASK-081)

### Files
| Path | Change | Purpose |
|---|---|---|
| None | — | No TASK-081 code, test, or config file was changed; pre-flight stopped before implementation. |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Live config/script boots the real host with configured free model and key | Not run (blocked before implementation) | Not run |
| 2 | Missing key/unreachable/quota fails clearly, never skips/mocks | Not run (blocked before implementation) | Not run |
| 3 | Default `yarn --cwd backend test` discovers no live spec | Not run (blocked before implementation) | Not run |
| 4 | Live suite verifies model behavior (data questions, write confirm/cancel/supersede, permissions, chats, memory, language, logging) | Not run (blocked before implementation; production host does not wire tools/agent/transcript to the real model) | Not run |
| 5 | Test users/data cleanup and no production data touched | Not run (blocked before implementation) | Not run |
| 6 | Live-test documentation clear | Not run (blocked before implementation) | Not run |
| 7 | Type check, lint, format, default exclusion check pass; live result recorded | Not run (blocked before implementation) | Not run |

Commands run (pre-flight only):
- `python .agents/skills/spec-driven-development/scripts/sdd_check.py check` : 0 errors, 5 warnings; flagged TASK-081 depending on [TASK-073](TASK-073-assistant-sse-messages-endpoint.md) (`In progress`) and a stale PRD reference
- Verified dependency [TASK-073](TASK-073-assistant-sse-messages-endpoint.md)'s DB-backed suite against a disposable PostgreSQL 19 test instance with PostGIS (`TEST_DATABASE_URL=postgres://postgres@127.0.0.1:55432/geowathiq_test`): `backend/test/assistant/conversations/jest.config.json` : 1 suite passed, 15 tests passed; [TASK-073](TASK-073-assistant-sse-messages-endpoint.md) marked Done and claim released
- Inspected `backend/src/modules/assistant/opencode/opencode-host.adapter.ts`, `assistant-turn.service.ts`, `assistant-tool-bridge.ts`, `assistant-agent.definition.ts`, `assistant.module.ts`, and `@opencode/sdk` type declarations : confirmed the host receives no agent definition/instructions and no tool plugin; tool handlers and rebuilt transcript are passed as metadata only

### Deviations
- First verified dependency [TASK-073](TASK-073-assistant-sse-messages-endpoint.md) in the same session (owner answer 2026-12-25: "Verify [TASK-073](TASK-073-assistant-sse-messages-endpoint.md) first, then TASK-081 (Recommended)") by creating a disposable local PostgreSQL test database; [TASK-073](TASK-073-assistant-sse-messages-endpoint.md) is now Done.
- Stopped TASK-081 before any code change after pre-flight found the production host wiring gap; owner answer 2026-12-25: "Route a Fix task first (Recommended)".

### Follow-ups
- Route through `task-planner` a Fix task owning `backend/src/modules/assistant/` to register the locked-down `assistant` agent definition/instructions and the in-process read/write-proposal/memory tool handlers with the real `@opencode/sdk` host (for example as an SDK plugin / agent config) and to seed rebuilt sessions with the bounded transcript, per [TDR-025](../tdrs/TDR-025-assistant-opencode-sdk-embedded-runtime.md), [TDR-027](../tdrs/TDR-027-assistant-tools-in-process-handlers.md), and [TDR-032](../tdrs/TDR-032-assistant-locked-down-agent-configuration.md).
- Pre-existing unrelated failure observed outside this task: `backend/test/assistant/opencode/assistant-boundaries.spec.ts` (already listed as a follow-up in [TASK-072](TASK-072-assistant-turn-orchestration.md)).
- Runtime prerequisite for executing the live suite after the Fix task: set `ASSISTANT_API_KEY` (and optionally `ASSISTANT_MODEL`) in the backend environment; it is currently absent from `backend/.env`.
