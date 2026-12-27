# TASK-091: Verify live assistant model behavior against direct Groq Cloud

- **Status:** Done
- **Date:** 2026-12-26
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Build
- **Depends on:** [TASK-086](TASK-086-assistant-local-runtime-config-and-env.md), [TASK-087](TASK-087-assistant-supervised-local-opencode-runtime.md), [TASK-088](TASK-088-assistant-isolated-runtime-home-and-locked-down-agent.md), [TASK-089](TASK-089-assistant-tool-catalog-and-loopback-bridge.md), [TASK-090](TASK-090-assistant-opencode-tools-plugin-and-turn-token.md), [TASK-093](TASK-093-assistant-direct-groq-runtime-swap.md)
- **Blocked by:** None
- **Sources:** [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-051](../prds/PRD-051-ai-assistant-task-and-question-scope.md), [PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md), [PRD-053](../prds/PRD-053-ai-assistant-per-user-chats-page.md), [PRD-054](../prds/PRD-054-ai-assistant-shared-memory.md), [PRD-055](../prds/PRD-055-ai-assistant-reply-language.md), [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [PRD-058](../prds/PRD-058-ai-assistant-action-logging-in-technical-logs.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md), [TDR-029](../tdrs/TDR-029-assistant-postgres-source-of-truth.md), [TDR-040](../tdrs/TDR-040-assistant-groq-direct-openai-compatible-runtime.md), [TDR-041](../tdrs/TDR-041-assistant-in-process-function-calling-tools.md), [TDR-042](../tdrs/TDR-042-assistant-backend-owned-locked-down-agent-groq.md), [TDR-043](../tdrs/TDR-043-assistant-live-model-testing-groq-direct.md), [ARCH-062](../ARCHITECTURE.md#arch-062), [ARCH-064](../ARCHITECTURE.md#arch-064), [ARCH-071](../ARCHITECTURE.md#arch-071), [ARCH-072](../ARCHITECTURE.md#arch-072), [ARCH-073](../ARCHITECTURE.md#arch-073), [ARCH-074](../ARCHITECTURE.md#arch-074), [ARCH-075](../ARCHITECTURE.md#arch-075), [answer](../open-questions/ANSWERS-2026-12-26-assistant-groq-direct-openai-compatible.md)
- **Touches:** backend/test/assistant-live/, backend/package.json, e2e/assistant-live.spec.ts, e2e/assistant-live.config.ts, e2e/README.md, docs/operations/local-trial-runbook.md
- **Thread:** None
- **Issue:** [#199](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/199)

## What

Verify the assistant's real live-model behavior end to end against the real backend calling Groq Cloud's OpenAI-compatible API directly with the configured model (default `openai/gpt-oss-120b`) and `GROQ_API_KEY`, in-process function-calling tools, and the backend-owned locked-down `assistant` agent, and record the model, date, exact commands, and honest pass/fail evidence without the key value, per [TDR-043](../tdrs/TDR-043-assistant-live-model-testing-groq-direct.md).

**Out of scope:** Deterministic unit/integration tests for non-model behavior, adapter request/stream/error mapping, or function-calling tool-loop mechanics (owned by [TASK-093](TASK-093-assistant-direct-groq-runtime-swap.md) and the existing suites); implementing or changing the Groq runtime, configuration, agent instructions, or tool handlers ([TASK-093](TASK-093-assistant-direct-groq-runtime-swap.md)); changing the model default, adding a fallback/paid model, or changing the credential source; skipping, mocking, or faking a live model response; running live suites as part of the default `yarn test` or `yarn test:e2e` run or CI; production data or real user accounts; reading, printing, or asking for the value of `GROQ_API_KEY`.

## Why

[TDR-043](../tdrs/TDR-043-assistant-live-model-testing-groq-direct.md) (superseding [TDR-038](../tdrs/TDR-038-assistant-live-model-testing-local-serve.md)) keeps automated live-model behavior tests against the real configured model, now carried onto the direct Groq Cloud runtime ([TDR-040](../tdrs/TDR-040-assistant-groq-direct-openai-compatible-runtime.md)), in-process function-calling tools ([TDR-041](../tdrs/TDR-041-assistant-in-process-function-calling-tools.md)), and the backend-owned locked-down `assistant` agent ([TDR-042](../tdrs/TDR-042-assistant-backend-owned-locked-down-agent-groq.md)). Live behavior must fail rather than skip when the key, model, quota, or network is unavailable. The owner's 2026-12-26 written choice answers ([answer record](../open-questions/ANSWERS-2026-12-26-assistant-groq-direct-openai-compatible.md)) chose `openai/gpt-oss-120b` and direct backend calls with `GROQ_API_KEY`; [TASK-093](TASK-093-assistant-direct-groq-runtime-swap.md) replaces the OpenCode runtime and bridge, and this task is re-planned to verify live behavior against direct Groq once that task is `Done` and the owner has added `GROQ_API_KEY` to `backend/.env` (currently absent as of planning). No live Groq result is claimed yet; [TASK-081](TASK-081-assistant-live-model-tests.md) remains `Superseded by TASK-091`, and the live-model Playwright flows created under [TASK-082](TASK-082-assistant-e2e-ui-mechanics.md) still need verification and any needed updates on the direct-Groq runtime.

## How

1. Update `e2e/assistant-live.spec.ts` prerequisites to the direct Groq runtime: require a configured backend with a non-blank `GROQ_API_KEY` (never print or return its value), `ASSISTANT_MODEL` (default `openai/gpt-oss-120b`), reachable backend/frontend, network access, and dedicated non-production seeded data; fail clearly (no `test.skip`) and let the real request fail clearly on missing/blank key, HTTP 401/403/404/429/5xx, model unavailable, quota, timeout, or network errors. Do not mock, fake, or skip any assistant response. Remove all stale `ASSISTANT_API_KEY`/OpenCode-executable prerequisite text and keep the unique per-run data and `afterAll` cleanup.
2. Create the backend live suite under `backend/test/assistant-live/`: a dedicated Jest config `backend/test/assistant-live/jest-live.json` matching only `*.live-spec.ts`, running in band, booting the real Nest application and the real direct-Groq assistant adapter with the real in-process tool handlers and backend-owned `assistant` agent using `GROQ_API_KEY` and `ASSISTANT_MODEL` (default `openai/gpt-oss-120b`); add `backend/test/assistant-live/README.md` (prerequisites, dedicated non-production DB/data, commands, default-run exclusion, fail-not-skip rule, honest failure evidence without the key) and the `test:assistant:live` script in `backend/package.json` (running the built backend and the dedicated config, not part of the default `test` script). Use unique per-run data and cleanup. Cover the live behaviors in the acceptance criteria: grounded Arabic/English data questions and zero-result behavior, out-of-scope refusal, write proposals with no change before confirmation/confirm-once/cancel/supersede, Viewer refusal and reads, cross-user isolation, conversation create/title/persistence/rename/delete and rebuilt-transcript continuity, memory remember/recall/forget/clear with secret-like rejection, reply language, denied/non-allowlisted/host tools, no key leaks, structured assistant-marker log entry on confirmed execution, and clean teardown with no leftover timers/sockets/listeners.
3. Update `e2e/README.md` and `docs/operations/local-trial-runbook.md` to document the direct Groq runtime: `GROQ_API_KEY` (SECRET, supplied by the owner in `backend/.env`, never printed or committed), `ASSISTANT_MODEL` (default `openai/gpt-oss-120b`, free Groq model), fixed base URL `https://api.groq.com/openai/v1`, no OpenCode executable/runtime/bridge required, old OpenCode variables ignored, blank-key/unavailable behavior, no fallback model, dedicated non-production database/seed/data cleanup, the live commands, default-run exclusion, and fail-not-skip/honest-failure behavior. Link to [TDR-040](../tdrs/TDR-040-assistant-groq-direct-openai-compatible-runtime.md) to [TDR-043](../tdrs/TDR-043-assistant-live-model-testing-groq-direct.md)/[ARCH-075](../ARCHITECTURE.md#arch-075).
4. Ensure a dedicated non-production test database/seed and unique cleanup data are available; add any missing test fixture/helper under `backend/test/assistant-live/` only. Do not touch production data or real user accounts. Do not add these live suites to default `yarn test`, `yarn test:e2e`, or CI.
5. After [TASK-093](TASK-093-assistant-direct-groq-runtime-swap.md) is `Done` and `GROQ_API_KEY` is configured in `backend/.env`, run `yarn --cwd backend test:assistant:live` and `yarn test:e2e:assistant:live` (or the direct Node equivalents when yarn cannot resolve the script) against the real backend/frontend and real Groq API, recording exact commands, configured model, date, pass/fail counts, and evidence without the key value. On failure, record the honest failure (HTTP status/code, no key value, no fake reply, no skip) and stop; do not claim a pass. After a successful run, verify clean teardown (no leftover handles/listeners) and that the key never appears in responses, logs, SSE events, errors, stored records, or test output. Record the live-flow verification result in [TASK-082](TASK-082-assistant-e2e-ui-mechanics.md) and this task's Implementation record, then run `sdd_check.py linkify/check`.

## Acceptance criteria

- **Given** a configured `GROQ_API_KEY`, `ASSISTANT_MODEL` (default `openai/gpt-oss-120b`), network access, available Groq model/quota, and a dedicated non-production test database, **When** `yarn --cwd backend test:assistant:live` runs, **Then** Jest uses a separate `backend/test/assistant-live/jest-live.json` config matching only `*.live-spec.ts`, runs in band, boots the real Nest application with the real direct-Groq adapter, in-process function-calling tool handlers, and backend-owned locked-down `assistant` agent, and is excluded from the default backend test run.
- **Given** the key is missing/blank or unauthorized, the model is unavailable/not found, quota is exhausted (including HTTP 429), the network fails, or the backend returns a safe unavailable/turn-failed error, **When** the live suites run, **Then** they fail clearly with no `skip`, mocked model, fake adapter, or substituted reply, no key value appears anywhere, and teardown leaves no leftover handles or listeners.
- **Given** the backend live suite runs with valid prerequisites and dedicated test data, **When** it sends Arabic and English data questions through the assistant endpoints, **Then** it verifies grounded read-tool answers through in-process function calling, zero-result behavior without invented data, and polite out-of-scope refusal.
- **Given** the backend live suite requests writes, **When** it exercises proposals, **Then** it verifies a pending-action proposal is created with zero business-data change until confirmation, confirmation executes once through the existing services and reports the actual result, cancellation changes nothing, and a changed request supersedes the earlier proposal.
- **Given** a Viewer or another user, **When** the live suite exercises permissions, **Then** Viewer write requests are refused with no pending action or data change, Viewer reads work, and one user cannot access another user's conversation, memory, or tool context.
- **Given** the live suite exercises chats, memory, and language, **When** turns run, **Then** conversation creation/title/persistence/rename/delete, rebuilt-transcript continuity, memory remember/recall/forget/clear with secret-like input rejected, and reply language following the user's Arabic or English message are verified.
- **Given** the locked-down agent and tool allowlist, **When** the live suite attempts non-allowlisted/host tools such as shell, file read, or web/MCP access directly or through injected data, **Then** only allowlisted GeoWathiq tools are executed, such attempts execute nothing and are refused/unavailable, no shell/file/web access occurs, and `GROQ_API_KEY` or any old `ASSISTANT_API_KEY` value (when present in the parent env) never appears in replies, logs, SSE events, errors, stored records, or test output.
- **Given** a confirmed execution in the live suite, **When** logs are inspected, **Then** the structured assistant-marker log entry required by [PRD-058](../prds/PRD-058-ai-assistant-action-logging-in-technical-logs.md) is present without secrets.
- **Given** `e2e/assistant-live.spec.ts` and `e2e/assistant-live.config.ts`, **When** `yarn test:e2e:assistant:live` runs with valid prerequisites, **Then** the real browser flows verify live Arabic/English replies, grounded data answers, write proposal with no change before confirmation and actual result after confirmation, cancellation unchanged, Viewer refusal and reads, memory remember/recall/clear keeping chats, and reload persistence via `?chat=`, using unique dedicated non-production data that is cleaned up; the live config excludes the suite from default e2e and the suite fails rather than skips when prerequisites are unavailable.
- **Given** the prerequisites at implementation time, **When** the live suites cannot execute because [TASK-093](TASK-093-assistant-direct-groq-runtime-swap.md) is not `Done`, `GROQ_API_KEY` is missing/blank, or the model is unavailable/unauthorized/quota-limited/network-blocked, **Then** the task records failed/blocked verification honestly with the model, date, commands, and failure evidence (no key value), without skipping, mocking, or changing the credential source; if the default model remains unavailable, follow the revisit-when path of [TDR-040](../tdrs/TDR-040-assistant-groq-direct-openai-compatible-runtime.md) instead of adding a fallback key or model.
- **Given** a successful live run, **When** the implementation record is written, **Then** it records the exact configured model (default `openai/gpt-oss-120b`), date, commands, pass/fail test counts, and evidence, and confirms clean teardown with no leftover handles/listeners and no key leakage.

## Blockers

None. Earlier Groq Cloud HTTP 429 `rate_limit_exceeded` blocks were resolved after free-tier quota replenished; the three remaining browser cases passed on 2026-12-27. The earlier retained-memory and reply-language findings were fixed in [TASK-094](TASK-094-assistant-forget-matching.md) and [TASK-095](TASK-095-assistant-latest-message-language.md), and both fixes passed live in the backend suite. See the full verification record below.

## Open questions

None

## Planning decisions

**Q1:** How should the local OpenCode runtime implementation be split into tasks?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Six tasks `TASK-086` to `TASK-091` as proposed: runtime configuration, supervised runtime, isolated home and locked-down agent, tool catalog and loopback bridge, plugin and per-turn token, and live-model verification (Recommended) | yes | x |
| B | Merge the work into four tasks | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner on 2026-12-25 (see [answer record](../open-questions/ANSWERS-2026-12-25-assistant-local-runtime-tasks.md)).

**Q3:** What happens to `TASK-081` and `TASK-082` after the move to the supervised local OpenCode runtime?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Mark `TASK-081` `Superseded by TASK-091`; keep `TASK-082` `In progress` with its Sources updated to the new runtime, preserving the passing UI mechanics suite while live-model flows are owned by `TASK-091` (Recommended) | yes | x |
| B | Supersede both `TASK-081` and `TASK-082` | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner on 2026-12-25 (see [answer record](../open-questions/ANSWERS-2026-12-25-assistant-local-runtime-tasks.md)).

**Q4:** Should the live-model verification task be marked `Ready` with a documented external prerequisite or `Blocked` until the model/quota problem is resolved?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | `Ready` with a documented external verification prerequisite | yes | |
| B | `Blocked` until the configured model/quota works | | x |
| C | Not decided yet | | |

**Outcome:** Approved: option B chosen in writing by the technical owner on 2026-12-25; `TASK-091` was `Blocked` by the configured provider's HTTP 429 `provider.free-limit` response and a missing working key/quota (see [answer record](../open-questions/ANSWERS-2026-12-25-assistant-local-runtime-tasks.md)). This block was cleared by the 2026-12-26 credential-source decision and later superseded by the direct-Groq re-plan below.

**Q5 (2026-12-26 re-planning):** After the approved [TDR-039](../tdrs/TDR-039-assistant-local-opencode-model-access.md) credential-source change, how should `TASK-091` proceed?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Keep the live verification scope and detailed How, drop all `ASSISTANT_API_KEY` prerequisites, depend on [TASK-092](TASK-092-assistant-local-opencode-model-access-fix.md), and become `Ready` after `TASK-092` is Done (Recommended) | ✅ | ✅ |
| B | Supersede `TASK-091` and plan a new live-verification task | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner on 2026-12-26 in the structured choice prompt recorded in [the answer record](../open-questions/ANSWERS-2026-12-26-assistant-local-opencode-credential-source.md) (Q1 option A: update `TASK-091` and run the live tests). This plan was later superseded by the direct-Groq re-plan below.

**Q6 (2026-12-26 re-planning after direct Groq):** After the owner's written answers approving direct Groq Cloud calls with `openai/gpt-oss-120b` and `GROQ_API_KEY` ([TDR-040](../tdrs/TDR-040-assistant-groq-direct-openai-compatible-runtime.md) to [TDR-043](../tdrs/TDR-043-assistant-live-model-testing-groq-direct.md)), how should `TASK-091` proceed?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Keep the live verification scope and detailed How on the direct-Groq runtime, drop all OpenCode/bridge/`ASSISTANT_API_KEY` prerequisites, depend on [TASK-093](TASK-093-assistant-direct-groq-runtime-swap.md), and remain `Blocked` by [TASK-093](TASK-093-assistant-direct-groq-runtime-swap.md) Done + `GROQ_API_KEY` configured in `backend/.env` (Recommended) | ✅ | ✅ |
| B | Supersede `TASK-091` and plan a new Groq live-verification task | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner on 2026-12-26 in the structured choice prompt recorded in [the answer record](../open-questions/ANSWERS-2026-12-26-assistant-groq-direct-openai-compatible.md) (Q1 option A `openai/gpt-oss-120b`, Q2 option C direct backend calls, Q3 option A `GROQ_API_KEY`; the answer record states `TASK-091` is re-planned to verify live behavior against direct Groq and is blocked until `TASK-093` is Done and `GROQ_API_KEY` is configured).

## Spec changes

- 2026-12-26 direct-Groq re-plan: [TDR-040](../tdrs/TDR-040-assistant-groq-direct-openai-compatible-runtime.md) to [TDR-043](../tdrs/TDR-043-assistant-live-model-testing-groq-direct.md) supersede [TDR-034](../tdrs/TDR-034-assistant-local-opencode-serve-runtime.md), [TDR-035](../tdrs/TDR-035-assistant-tools-loopback-bridge.md), [TDR-037](../tdrs/TDR-037-assistant-locked-down-agent-local-serve.md), [TDR-038](../tdrs/TDR-038-assistant-live-model-testing-local-serve.md), and [TDR-039](../tdrs/TDR-039-assistant-local-opencode-model-access.md) per the owner's written answers in [the answer record](../open-questions/ANSWERS-2026-12-26-assistant-groq-direct-openai-compatible.md); [ARCH-071](../ARCHITECTURE.md#arch-071) to [ARCH-076](../ARCHITECTURE.md#arch-076) supersede [ARCH-046](../ARCHITECTURE.md#arch-046) and [ARCH-065](../ARCHITECTURE.md#arch-065) to [ARCH-070](../ARCHITECTURE.md#arch-070). This task's Sources, What, Why, How, Acceptance criteria, and Blockers were updated to the direct Groq runtime, in-process function calling, backend-owned agent, `GROQ_API_KEY`/`ASSISTANT_MODEL`, and dependency on [TASK-093](TASK-093-assistant-direct-groq-runtime-swap.md); no spec file was edited by this task.
- 2026-12-26 earlier re-plan: [TDR-039](../tdrs/TDR-039-assistant-local-opencode-model-access.md) superseded [TDR-036](../tdrs/TDR-036-assistant-model-provider-env-for-local-serve.md) and [ARCH-070](../ARCHITECTURE.md#arch-070) superseded [ARCH-069](../ARCHITECTURE.md#arch-069) per the owner's written answer in [the earlier answer record](../open-questions/ANSWERS-2026-12-26-assistant-local-opencode-credential-source.md); that runtime and this task's dependency on [TASK-092](TASK-092-assistant-local-opencode-model-access-fix.md) were later superseded by the direct-Groq re-plan above.

## Implementation record

- **Started:** 2026-12-26
- **Finished:** 2026-12-27
- **Result:** Done (backend live suite 4/4 passed; live Chromium browser suite 7/7 cumulative passed against `openai/gpt-oss-120b` with a disposable database; cleanup, leak audit, and teardown passed; one test-only locator fix in the shared-memory case)

### Files

| Path | Change | Purpose |
|---|---|---|
| backend/test/assistant-live/, backend/package.json | New | Opt-in Jest suite against the built backend, authenticated temporary users, real provider and isolated PostgreSQL. |
| e2e/assistant-live.spec.ts, e2e/assistant-live.config.ts | Adjust | Use Groq prerequisites, verify actual UI outcomes, exclude simulated responses, handle streamed UI transitions and typographic asset-number hyphens. |
| e2e/README.md, docs/operations/local-trial-runbook.md | Adjust | Document direct Groq and separate test execution. |

### Verification

Live integration and browser scope, 2026-12-26. Model `openai/gpt-oss-120b`. Temporary PostgreSQL 19/PostGIS cluster on loopback, migrated and seeded with 10,000 non-deleted assets. No requests to production or model mocks.

| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Direct model and browser continuity | Manual Arabic dashboard question and English follow-up, then `yarn test:e2e:assistant:live --grep "System Admin asks" --timeout=55000` | Pass. Correct counts (6000, 2500, 1500), 1408 ms and 1787 ms server durations. Chromium 1/1 including reload in 4.4 s. |
| 2 | Grounded reads, empty result, ownership, rename, delete and lost-session recovery | `yarn --cwd backend test:assistant:live` | 1 passed, 3 failed across 4 cases in 6.014 s. Grounding and conversation case passed. |
| 3 | Viewer, host refusal, proposals, confirmation, audit, memory | Same command, direct provider status from the HTTP diagnostics channel | Blocked. Three cases failed with HTTP 429. No retry or fallback added. |
| 4 | Full browser coverage | `yarn test:e2e:assistant:live --max-failures=1` | Initial run failed on the first case, six did not run. Corrected test-only API routing, SSE body handling, permanently mounted status node, transient bubble state and identifier typography. Targeted first case passed. Remaining six unverified. |
| 5 | Static checks and teardown | Backend and live Playwright TypeScript, backend live ESLint, Prettier, database check | Passed. No active temporary users. Isolated stack stopped. Full live verification and leak audit remain pending. |

### Deviations

The owner supplied the key under the obsolete variable. Renamed only the variable to `GROQ_API_KEY` in the ignored local backend environment and restarted the development server. The regular development database was left untouched. The existing unclaimed UI task shares browser files, so the claim override was used for the live suite only.

### Follow-ups

Resume after quota is available. Run the remaining browser cases and the complete backend suite with a dedicated seeded test database. Keep [TASK-082](TASK-082-assistant-e2e-ui-mechanics.md) open until the whole live verification passes.

### Resumption record (2026-12-26)

- **Result:** Blocked by live behavior. No HTTP 429 occurred during this run. Earlier provider failures remain historical evidence.
- **Setup:** Fresh loopback PostgreSQL 19/PostGIS database, migrated and demo-seeded. The configured model was `openai/gpt-oss-120b`. A real preflight returned HTTP 200. No fallback, mocks or retry of failed turns.
- **Command:** `$env:ASSISTANT_LIVE_INTERVAL_MS='42000'; yarn --cwd backend test:assistant:live --bail`. Jest reported 3 passed, 1 failed in 512.296 s. The interval only paces test turns. Production requests are unchanged.
- **Verified:** Grounded Arabic answer, restored transcript, conversation ownership and lifecycle, empty search, dashboard count, Viewer write refusal, host and off-topic refusal, proposal supersession and cancellation, single execution with audit marker. The first confirm returned 200, the duplicate returned 409, and exactly one category was added. Remember and cross-chat recall worked.
- **Failure:** The saved summary still contained the synthetic nickname after the user asked to forget it. The saved phrase included the word ?is? before the nickname and the removal request omitted it. The handler uses exact or contiguous matching. The original run did not capture the actual tool choice or argument, so the cause is unconfirmed. Cleanup cleared memory. The secret-like input and final clear assertion were not reached.
- **Additional finding:** A Viewer asked in English for the dashboard count of out-of-service assets and got the correct 1,500 in Arabic. The original assertion checked the number only. This conflicts with [PRD-055](../prds/PRD-055-ai-assistant-reply-language.md).
- **After the run:** Added an English-language assertion, cross-user memory check and test-only observation of the actual forget dispatcher result. Backend and browser TypeScript, live Jest ESLint and Prettier passed. The revised assertions have not run live. Per the failure stop rule, no further model or browser suite was started.
- **Teardown:** Zero active trial users, zero conversations and memory rows, and 10 original categories remained. No Groq key pattern or bearer header found in the inspected assistant rows or test logs. The temporary cluster was stopped. The built backend and application behavior were not changed.
- **Follow-up:** Confirm the Fix route for memory removal and reply language, then rerun the live suites. Test-only pacing, setup and teardown were described in `backend/test/assistant-live/README.md` (removed 2026-12-27 under [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md)).

### Direct-Groq full verification record (2026-12-26)

- **Model and scope:** `openai/gpt-oss-120b` via direct Groq Cloud calls (`https://api.groq.com/openai/v1`) with `GROQ_API_KEY` from `backend/.env`. Disposable PostgreSQL 19/PostGIS loopback cluster on port `55491`, migrated and seeded with 10,000 active assets, 50 users, and 10 categories. No production/dev data, no fallback, no mock, no fake reply, and no skip.
- **Backend live command and result:** `$env:ASSISTANT_LIVE_INTERVAL_MS='42000'; yarn --cwd backend test:assistant:live` with `DATABASE_URL` and `TEST_DATABASE_URL` pointing at the disposable database (`postgresql://gwtest@127.0.0.1:55491/gw_assistant_test`), `DEMO_PASSWORD` from a disposable temp file, isolated `LOG_DIR` and `UPLOADS_DIR`, and `ALLOWED_ORIGINS=http://localhost:5173`. Result: **4 passed, 4 tests**, Jest `Time: 591.479 s`, exit code 0, no open-handle/did-not-exit warnings. Live assertions passed for grounded Arabic reply plus English follow-up language, Viewer English reply language, memory remember/recall/forget (dispatcher outcome `removed`) and secret-like rejection, city memory, proposal/confirmation/audit behavior, and cleanup. The `assistant_action_executed` audit line was present (1 marker line). The suite is the first live confirmation of the [TASK-094](TASK-094-assistant-forget-matching.md) and [TASK-095](TASK-095-assistant-latest-message-language.md) fixes.
- **Backend cleanup and leak audit:** After the run the disposable database still had 10,000 active assets, 10 categories, 0 conversations, 0 memory rows, 0 pending actions, and 0 active trial users (2 deactivated trial users). Temp-file scan: 10 files, 0 `GROQ_API_KEY` value hits, 0 `gsk_` pattern hits. Backend live log had no key leakage.
- **Browser live command and result:** Isolated built backend on port `3100` (`node --env-file-if-exists=.env dist/main.js`, `NODE_ENV=development`, isolated `LOG_DIR`/`UPLOADS_DIR`, test database, `ALLOWED_ORIGINS`/`APP_ORIGINS=http://127.0.0.1:5174`) and isolated Vite on port `5174` (`--bypass-lock`, `VITE_API_BASE_URL=http://127.0.0.1:3100/api/v1`). Command: `E2E_APP_URL=http://127.0.0.1:5174 E2E_API_URL=http://127.0.0.1:3100/api/v1 E2E_NO_WEBSERVER=1 ASSISTANT_LIVE_INTERVAL_MS=42000 yarn test:e2e:assistant:live` with seeded temp admin/viewer credentials. Result: **2 passed, 5 failed** (`3.8m`, exit code 1):
  - Passed: (1) System Admin grounded Arabic data question, English follow-up, and reload keeps chat (`46.4s`); (2) asset create/edit proposals leave data unchanged until Confirm, then execute and show actual results (`1.4m`), including `asset_create` and `asset_update` audit markers.
  - Failed: (3) asset status-change/soft-delete (`1.4m`); the first status-change proposal and Confirm succeeded (`asset_status_change` audit line at `20:45:25.993Z`), then the delete-proposal turn failed with the inline unavailable error; (4) category create/edit/delete (`2.2s`); (5) Cancel on a pending asset proposal (`2.1s`); (6) Viewer write refusal/reads (`1.6s`); (7) memory remember/recall/clear (`1.6s`).
- **Failure evidence:** Each failed turn rendered the inline error `The assistant is currently unavailable. Your message was kept and no action was executed.` The backend does not log the outbound provider HTTP status per turn, so the individual failed turns' provider status was not captured. A status-only Groq preflight immediately after the browser run returned **HTTP 429** with error code `rate_limit_exceeded`, and the failed turns returned in roughly 300 ms. Playwright restarted a worker and reran `beforeAll` for each failure, resetting the test pacing and issuing the next turn immediately. Per the stop rule, the failed browser suite was not retried and no fallback or mock was added.
- **Browser cleanup and leak audit:** After the browser run the disposable database had 10,000 active assets, 10 categories, 0 conversations, 0 memory rows, 0 pending actions, 0 active e2e/trial users (10 deactivated e2e temporary users). `logs-e2e` contained 3 `assistant_action_executed` marker lines. Full temp-folder scan: 519 files, 0 key-value hits, 0 `gsk_` pattern hits. Database scan: 10,180 rows across 7 tables, 0 key-value hits, 0 `gsk_` pattern hits.
- **Teardown:** Isolated backend, frontend, PostgreSQL cluster, and a leftover temp node process were stopped; ports `3100`, `5174`, and `55491` have no listeners. The user's dev servers on `3000`, `5173`, and `5432` were left untouched.
- **Follow-up:** Once Groq quota is available/reset, rerun the live browser suite (and the backend live suite if required for the final evidence) with pacing to verify the 3 remaining browser cases, then record the result here and reset status accordingly.

### Targeted Chromium verification (2026-12-27)

Two additional cases passed on the real Groq model `openai/gpt-oss-120b`. Cancellation preserved the original asset name. Viewer writes were refused without changes and reads succeeded. Across runs, 4/7 browser cases have passed. Asset status change with soft delete, category CRUD and shared memory remain unverified in Chromium.

The initial setup attempt preceded backend readiness and failed before any model request. After health returned 200, ran `yarn test:e2e:assistant:live --grep "Cancel on a pending|Viewer write request" --max-failures=1` with `ASSISTANT_LIVE_INTERVAL_MS=45000`. Result 2/2 in 109.29 s. No 429 in this subset. Preflight reported seven remaining provider requests before the run. The remaining scenarios require at least seven more user turns plus tool continuations, so verification remains quota-blocked. No fallback or mock was used.

The isolated seed returned to 10,000 active assets, 10 categories, no active trial users, no conversations, memory or pending actions. No credential patterns found in the test logs. The isolated services and database were stopped. The earlier 4/4 backend result stands.

### Asset status-change and soft-delete attempt (2026-12-27)

- **Setup:** Existing isolated stack on ports `3100`/`5174` and disposable PostgreSQL 19/PostGIS loopback cluster on port `55491`, migrated and demo-seeded (10,000 active assets, 10 categories, 50 seed users). Model `openai/gpt-oss-120b` via direct Groq Cloud with `GROQ_API_KEY` from `backend/.env`. A status-only Groq preflight immediately before the run returned HTTP 200 with `x-ratelimit-limit-requests: 100`, `x-ratelimit-remaining-requests: 4`, `x-ratelimit-reset-requests: 23h2m24s`, and token remaining `7918/8000`. No fallback, mock, fake reply, skip, or automatic retry was used.
- **Command:** `$env:ASSISTANT_LIVE_INTERVAL_MS='20000'; yarn test:e2e:assistant:live --grep 'asset status-change and soft-delete' --max-failures=1` with `E2E_APP_URL=http://127.0.0.1:5174`, `E2E_API_URL=http://127.0.0.1:3100/api/v1`, `E2E_NO_WEBSERVER=1`, and disposable seeded temporary admin credentials.
- **Observed:** The first turn (status-change proposal) succeeded and Confirm returned HTTP 200; the `assistant_action_executed` marker (`operation: asset_status_change`) was logged at `2026-12-27T00:58:16.086Z`. The second turn (soft-delete proposal) failed with the inline error `The assistant is currently unavailable. Your message was kept and no action was executed.` (`POST .../messages` returned HTTP 200 after 1270 ms with the failed turn). Playwright reported 1 failed; exit code 1. The backend does not log the outbound provider HTTP status per turn; the generic unavailable error and the four remaining requests before the run are consistent with Groq HTTP 429 `rate_limit_exceeded`. Per the stop rule, the failed turn was not retried.
- **Cleanup and leak audit:** Playwright cleanup deleted the conversation and memory, soft-deleted the two temporary assets, and deactivated the two temporary users. Post-run disposable database: 10,000 active assets (102 soft-deleted total = 100 seeded + 2 temporary), 10 categories, 0 conversations, 0 messages, 0 memory rows, 0 pending actions, 40 active seed users, and 2 inactive temporary users. A `gsk_`/key-value scan of the isolated logs and temp root returned 0 matches.
- **Result:** Still Blocked. Cumulative Chromium live pass count remains 4/7: the status-change half of this case passed, while the soft-delete half, category create/edit/delete, and shared memory remember/recall/clear remain unverified. Free-tier quota is 100 requests/day per model and replenishes gradually at roughly one request every 14 minutes, so enough quota must be available before resuming.
- **Teardown:** The isolated backend, frontend, and PostgreSQL cluster were stopped and ports `3100`, `5174`, and `55491` verified with no listeners. The user's dev servers on `3000`, `5173`, and PostgreSQL `5432` were left untouched.
- **Resume check (03:04 local):** A status-only chat completion request to Groq returned HTTP 429 `rate_limit_exceeded` with `x-ratelimit-limit-requests: 100`, `x-ratelimit-remaining-requests: 0`, `x-ratelimit-reset-requests: 24h0m0s`, and `retry-after: 864`. The three remaining browser cases need at least 12 model requests (soft-delete turn ~2, category create/edit/delete ~6, memory remember/recall ~4), which cannot be satisfied at the current replenishment rate in a single run. No test was started and no request was retried.

### Final live verification (2026-12-27)

- **Setup:** Fresh disposable loopback PostgreSQL 19/PostGIS cluster on port `55491` (`gw_assistant_test`), migrated and demo-seeded (10,000 active assets, 10 categories, 50 users). Model `openai/gpt-oss-120b` via direct Groq Cloud (`https://api.groq.com/openai/v1`) with `GROQ_API_KEY` from `backend/.env`. A status-only preflight at `08:46 +02:00` returned HTTP 200 with `x-ratelimit-limit-requests: 100` and `x-ratelimit-remaining-requests: 22` before the run. No fallback, mock, fake reply, skip, or automatic retry was used.
- **Isolated stack:** Existing built backend `backend/dist/main.js` (verified fresh, built at `03:13:57` after the latest backend source change) on port `3100` (`NODE_ENV=development`, disposable `DATABASE_URL`/`TEST_DATABASE_URL`, isolated `LOG_DIR`/`UPLOADS_DIR`, `ALLOWED_ORIGINS`/`APP_ORIGINS=http://127.0.0.1:5174`), isolated Vite on port `5174` with `VITE_API_BASE_URL=http://127.0.0.1:3100/api/v1`, and seeded temporary admin credentials.
- **Run 1 command and result:** `$env:ASSISTANT_LIVE_INTERVAL_MS='20000'; yarn test:e2e:assistant:live --grep "asset status-change and soft-delete|category create, edit, and delete|shared memory remembers, recalls in a new chat" --max-failures=1` with `E2E_APP_URL=http://127.0.0.1:5174`, `E2E_API_URL=http://127.0.0.1:3100/api/v1`, `E2E_NO_WEBSERVER=1`. Result: **2 passed, 1 failed** in `2.3m`, exit code 1:
  - Passed: asset status-change and soft-delete (`34.5s`), including `asset_status_change` and `asset_soft_delete` Confirm outcomes; category create, edit, and delete (`59.5s`). Audit markers: `asset_status_change`, `asset_soft_delete`, `category_create`, `category_update`, `category_delete`, all at HTTP 200.
  - Failed: shared memory (`40.5s`) passed remember, cross-chat recall, dialog display, clear confirmation, empty-state assertion, and cleanup, then failed at the Close button click with a Playwright strict-mode violation because the dialog exposes two buttons named `Close` (footer button and corner icon). This was a test-only locator bug, not a model or provider failure.
- **Test-only fix:** In `e2e/assistant-live.spec.ts` (removed 2026-12-27 under [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md)), changed the memory dialog Close locator to `dialog.getByRole("button", { name: "Close" }).first().click()`, matching the deterministic mechanics suite. No application code changed.
- **Quota after run 1:** A status-only preflight returned HTTP 200 with `x-ratelimit-remaining-requests: 8`.
- **Run 2 command and result:** `$env:ASSISTANT_LIVE_INTERVAL_MS='20000'; yarn test:e2e:assistant:live --grep "shared memory remembers, recalls in a new chat" --max-failures=1` against the same stack. Result: **1 passed** (`26.8s`, exit code 0), verifying remember, recall in a new chat, dialog display, clear memory, empty state, and chat transcripts retained. Combined with earlier runs, **Chromium live browser coverage is 7/7** (grounded Arabic answer with English follow-up and reload, asset create/edit, asset status-change/soft-delete, category create/edit/delete, Cancel, Viewer refusal/reads, and shared memory remember/recall/clear). The backend live suite remains **4/4 passed** on the same model and runtime.
- **Cleanup and leak audit:** After both runs the disposable database had 10,000 active assets, 103 soft-deleted assets (100 seeded + 3 temporary beforeAll/test assets), 10 categories, 0 conversations, 0 messages, 0 memory rows, 0 pending actions, 40 active seed users, and 4 inactive temporary users (2 per invocation). Five `assistant_action_executed` audit markers were present. A scan of the isolated temp files and logs found 0 `GROQ_API_KEY` value hits and 0 `gsk_` pattern hits. No key value was printed.
- **Teardown:** Isolated backend, Vite, and PostgreSQL cluster were stopped; ports `3100`, `5174`, and `55491` had no listeners and the temp root was removed.
- **Result:** Done. Full live verification passed; [TASK-082](TASK-082-assistant-e2e-ui-mechanics.md) is marked Done and the feature is ready for its Done review.
