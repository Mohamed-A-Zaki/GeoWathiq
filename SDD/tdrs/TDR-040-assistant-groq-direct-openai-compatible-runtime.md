# TDR-040: AI assistant runtime calls Groq Cloud's OpenAI-compatible API directly from the backend

- **Status:** Approved
- **Date:** 2026-12-26
- **Related:** [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-055](../prds/PRD-055-ai-assistant-reply-language.md), [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [PRD-058](../prds/PRD-058-ai-assistant-action-logging-in-technical-logs.md), [TDR-007](TDR-007-nestjs-v12.md), [TDR-010](TDR-010-repo-layout-separate-folders.md), [TDR-017](TDR-017-local-only-deferred-hosting.md), [TDR-020](TDR-020-testing-strategy.md), [TDR-025](TDR-025-assistant-opencode-sdk-embedded-runtime.md), [TDR-026](TDR-026-assistant-model-provider-configuration.md), [TDR-029](TDR-029-assistant-postgres-source-of-truth.md), [TDR-034](TDR-034-assistant-local-opencode-serve-runtime.md), [TDR-035](TDR-035-assistant-tools-loopback-bridge.md), [TDR-036](TDR-036-assistant-model-provider-env-for-local-serve.md), [TDR-037](TDR-037-assistant-locked-down-agent-local-serve.md), [TDR-039](TDR-039-assistant-local-opencode-model-access.md), [TDR-041](TDR-041-assistant-in-process-function-calling-tools.md), [TDR-042](TDR-042-assistant-backend-owned-locked-down-agent-groq.md), [TDR-043](TDR-043-assistant-live-model-testing-groq-direct.md), [ARCH-071](../ARCHITECTURE.md#arch-071), [ARCH-074](../ARCHITECTURE.md#arch-074)
- **Sources:** Written choice answers recorded in [ANSWERS-2026-12-26-assistant-groq-direct-openai-compatible.md](../open-questions/ANSWERS-2026-12-26-assistant-groq-direct-openai-compatible.md) (Q1 option A, Q2 option C, Q3 option A)
- **Supersedes:** [TDR-034](TDR-034-assistant-local-opencode-serve-runtime.md), [TDR-039](TDR-039-assistant-local-opencode-model-access.md)

## Context
The assistant runtime was moved on 2026-12-25/26 to a backend-supervised local `opencode serve` child process reached through `@opencode/client` ([TDR-034](TDR-034-assistant-local-opencode-serve-runtime.md)) with credential handling revised twice ([TDR-036](TDR-036-assistant-model-provider-env-for-local-serve.md), [TDR-039](TDR-039-assistant-local-opencode-model-access.md)); before that it used the embedded `@opencode/sdk` ([TDR-025](TDR-025-assistant-opencode-sdk-embedded-runtime.md)). The live path still depended on an installed OpenCode executable and could return model-unavailable errors on the owner's machine.

On 2026-12-26 the owner asked to use Groq Cloud through its OpenAI-compatible API (`https://console.groq.com/docs/openai`) with a free OpenAI GPT OSS model. Groq documents an OpenAI-compatible API at base URL `https://api.groq.com/openai/v1` authenticated by a Groq API key, with `openai/gpt-oss-120b` featured among the self-serve models. In the structured choice prompt recorded in [the answer record](../open-questions/ANSWERS-2026-12-26-assistant-groq-direct-openai-compatible.md), the owner chose `openai/gpt-oss-120b` (Q1 option A), direct calls from the backend instead of OpenCode or a local server (Q2 option C), and the environment variable name `GROQ_API_KEY` in `backend/.env` (Q3 option A). The project still targets local trial delivery on one backend machine ([TDR-017](TDR-017-local-only-deferred-hosting.md)); no live Groq request has been executed yet and the key value is supplied by the owner directly in `backend/.env`.

## Options offered and your choice

### Q1 (2026-12-26): Which Groq Cloud model should the assistant use?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | `openai/gpt-oss-120b` — featured OpenAI open-weight model on Groq, strongest on the production list | ✅ | ✅ |
| B | `openai/gpt-oss-20b` — faster and lighter, lower quality and cost | | |
| C | Another Groq model — exact model ID from the Groq Models page | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-26 in writing.

### Q2 (2026-12-26): How does the backend connect to Groq?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | OpenCode + custom Groq provider — keep the local `opencode serve` runtime and add an OpenAI-compatible `groq` provider to the isolated config | ✅ | |
| B | OpenCode built-in Groq provider — rely on OpenCode's native Groq support and pass the key to the child | | |
| C | Call Groq directly from the backend — drop OpenCode and call the OpenAI-compatible API directly, rewiring tools and memory | | ✅ |
| D | Not decided yet | | |

**Outcome:** Approved: option C chosen on 2026-12-26 in writing.

### Q3 (2026-12-26): What environment variable name holds the Groq API key?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | `GROQ_API_KEY` — clear Groq-specific name validated by the backend at runtime, never logged or exposed | ✅ | ✅ |
| B | `ASSISTANT_API_KEY` — reuse the old name and treat its value as the Groq key | | |
| C | Another name | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-26 in writing.

## Decision
The GeoWathiq backend calls Groq Cloud's OpenAI-compatible API directly over HTTPS for every assistant turn; the OpenCode runtime, child process, local server, CLI executable, and `@opencode/*` client/SDK packages are removed from the assistant runtime.

- **Provider and endpoint:** the Groq base URL is fixed in backend code as `https://api.groq.com/openai/v1`; assistant chat turns call `POST /openai/v1/chat/completions` with the OpenAI-compatible request shape (`model`, `messages`, `stream`, `tools` per [TDR-041](TDR-041-assistant-in-process-function-calling-tools.md)) and `Authorization: Bearer <GROQ_API_KEY>`. No configurable third-party base URL, proxy, local tunnel, or alternative provider transport is added; no OpenCode executable, CLI, local server, `@opencode/client`, `@opencode/sdk`, loopback bridge listener, plugin asset, or runtime home/workspace is used or required.
- **Model selection:** `ASSISTANT_MODEL` remains the single backend model setting, default `openai/gpt-oss-120b` (the exact Groq model ID). Blank or absent uses the default; an explicit value is trimmed and must be a non-empty model ID without whitespace or control characters (for example `openai/gpt-oss-120b`, `openai/gpt-oss-20b`). A malformed explicit value marks the assistant unconfigured without crashing the backend and without echoing the value in errors. Changing the model is an environment-only change; there is no automatic fallback model and no retry against a secondary model.
- **Credential:** `GROQ_API_KEY` is read only through validated backend configuration (`backend/src/config/`). It is required for the assistant to be configured: absent, blank, or whitespace-only means assistant endpoints return the unavailable behavior of [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md) while the rest of the backend starts and serves normally. The key is sent only in the outbound `Authorization` header to the fixed Groq base URL; it is never logged, returned in API/SSE/error payloads, persisted, rendered to the frontend, placed in model-visible prompts, or copied into any generated file. The former `ASSISTANT_API_KEY`, `ASSISTANT_OPENCODE_BIN`, and `ASSISTANT_RUNTIME_DIR` environment entries are no longer read and are ignored if left in an untracked `.env`; the owner adds the real `GROQ_API_KEY` to `backend/.env` directly and it is never requested or printed in chat, docs, or tests.
- **Conversation and state:** Postgres remains the source of truth for conversations, messages, pending actions, and memory ([TDR-029](TDR-029-assistant-postgres-source-of-truth.md)). Each turn builds the model request from the stored conversation transcript, the recent transcript window, and the shared memory summary; no remote session id is required and no state lives only in a child process. The stored session-id field mapping in Postgres remains compatible, and a conversation is still owned and scoped by the authenticated user.
- **Streaming and turn events:** the Groq adapter streams text deltas as they arrive and emits the same assistant turn events consumed by the turn service (`session.text.delta`, `session.idle`, `session.execution.failed`, `session.step.failed` or their direct equivalent inside the adapter boundary) so SSE behavior (`delta`, `proposal`, `result`, `error`, `done`) and persistence rules are unchanged ([TDR-031](TDR-031-assistant-sse-streaming-api.md), [ARCH-055](../ARCHITECTURE.md#arch-055)). A bounded request timeout and abort on client disconnect/shutdown apply; no turn is automatically retried.
- **Error mapping:** an unconfigured assistant (missing/invalid `ASSISTANT_MODEL` or missing/blank `GROQ_API_KEY`) yields HTTP 503 `ASSISTANT_UNAVAILABLE` before streaming with a fixed safe message. Groq HTTP errors (401/403 unauthorized, 404 model not found, 429 rate/free-limit reached, 5xx), network failures, timeouts, and malformed responses map to the assistant unavailable/turn-failed behavior of [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md): the user's message stays persisted, a localized error is shown, no action executes, no fake reply is substituted, and no automatic retry occurs. Provider response bodies and request URLs/headers are never forwarded to the client, logs, or SSE events; at most a fixed safe error code/reason and non-secret HTTP status are recorded.
- **Adapter boundary:** the existing `AssistantHostAdapter` contract (configured check, start, create/rebuild session, prompt, subscribe, close) remains the only surface used by assistant services, implemented by a Groq host adapter under `backend/src/modules/assistant/groq/`. Assistant services keep working with a deterministic fake adapter in tests. The runtime folder and its files are replaced/renamed from `modules/assistant/opencode/` to `modules/assistant/groq/`; no assistant file imports `@opencode/client`, `@opencode/sdk`, or `@opencode/*` packages at runtime, and those packages and the OpenCode runtime config/build assets are removed from `backend/package.json` and the backend build.
- **No fallback:** there is no OpenCode fallback, embedded runtime fallback, local-account fallback, secondary provider, or fixed reply; a Groq failure affects assistant endpoints only and never crashes the rest of the backend.

## Options considered
### Option C of Q2 with Option A of Q1 and Option A of Q3: Direct backend calls to Groq's OpenAI-compatible API with `openai/gpt-oss-120b` and `GROQ_API_KEY` (chosen)
- Pros: removes the local OpenCode executable, child process, lifecycle supervision, loopback bridge, and plugin compatibility surface; one process and one HTTP contract; the model is an explicit, free OpenAI open-weight model on Groq; configuration is two clear values (`ASSISTANT_MODEL`, `GROQ_API_KEY`); tool calling is standard OpenAI-compatible function calling executed in process; fewer moving parts and failure modes for the local trial.
- Cons: the backend now handles a provider secret directly (mitigated by config-only reading, header-only use, and no-log/no-echo rules); the assistant depends on Groq Cloud availability, network, and the chosen model's free-tier quota/rate limits; a provider/API-shape change on Groq's side requires adapter updates; migrating removes the child-runtime code and tests, which must be replaced by deterministic adapter tests and live Groq tests.

### Option A of Q2: Keep local OpenCode and add a custom Groq provider
- Pros: keeps the child-process isolation and existing bridge/plugin/tool code; the model swap is mostly configuration.
- Cons: retains the OpenCode executable dependency, child supervision, isolated home/workspace, plugin compatibility, and the loopback bridge and token machinery that were the source of recent failures; the owner explicitly chose the direct route over this option.
- Why not: more moving parts and the owner preferred calling Groq directly from the backend.

### Option B of Q2: OpenCode built-in Groq provider
- Pros: no custom provider block; uses documented OpenCode provider support.
- Cons: still depends on OpenCode's executable/version, provider naming, and child configuration; less direct control over the exact model ID and request contract than calling the documented OpenAI-compatible API.
- Why not: same child-runtime drawbacks as option A and the owner chose direct calls.

### Option B of Q1 / Option B of Q3 (not chosen)
- `openai/gpt-oss-20b` is lighter and cheaper but lower quality; the owner chose the 120b model.
- Reusing `ASSISTANT_API_KEY` would keep a misleading name and an old value of unknown origin; the owner chose the explicit `GROQ_API_KEY`.

## Consequences
- Positive: the assistant needs no OpenCode installation or child process; configuration is explicit (`ASSISTANT_MODEL`, `GROQ_API_KEY`); the runtime is one in-process adapter against a documented OpenAI-compatible API; error, persistence, ownership, pending-action, memory, SSE, and UI contracts remain as approved.
- Negative / trade-offs we accept: Groq Cloud and its free-tier limits/availability are now a hard dependency for live replies; the backend holds a provider API key and must keep it strictly secret; the OpenAI-compatible request/stream/tool-call shapes must be maintained against Groq's API; the removed OpenCode runtime/bridge/plugin code and tests are retired rather than kept as a fallback.
- Follow-ups: implement the runtime/config/adapter replacement in a planned task ([TASK-093](../tasks/TASK-093-assistant-direct-groq-runtime-swap.md)); update architecture rules ([ARCH-071](../ARCHITECTURE.md#arch-071), [ARCH-074](../ARCHITECTURE.md#arch-074)); update `backend/.env.example`, runbook, and live-test docs; run deterministic tests and then the honest live verification of [TASK-091](../tasks/TASK-091-assistant-live-model-tests-local-serve.md).

## Verification
- With `GROQ_API_KEY` set and `ASSISTANT_MODEL` at its default `openai/gpt-oss-120b`, a real assistant turn through the backend reaches `POST https://api.groq.com/openai/v1/chat/completions` with the `Authorization: Bearer` header and returns streamed real model text; with the key or model missing/blank/invalid, assistant endpoints return `ASSISTANT_UNAVAILABLE` (HTTP 503 before streaming) while the rest of the backend starts and serves normally and no value is echoed.
- No assistant runtime path spawns a child process, imports `@opencode/client` or `@opencode/sdk`, loads a plugin, starts a loopback bridge/listener, or requires an `opencode` executable; `@opencode/*` packages are absent from `backend/package.json`.
- Deterministic adapter tests with a stubbed HTTP transport cover request shape (fixed base URL, model, messages, tools, stream), streamed text deltas, tool-call turns, HTTP 401/403/404/429/5xx, network failure, timeout, abort, and malformed response; in every failure the turn emits the safe error mapping, persists the user message, executes no action, and never contains the key or raw provider body in logs/errors/SSE.
- A dummy `GROQ_API_KEY` placed in the environment never appears in logs, errors, SSE events, HTTP responses, built assets, generated files, or the database; old `ASSISTANT_API_KEY`, `ASSISTANT_OPENCODE_BIN`, and `ASSISTANT_RUNTIME_DIR` values are ignored.
- Changing only `ASSISTANT_MODEL` changes the requested Groq model ID without a code change; there is no fallback model and no automatic retry on failure.

## Revisit when
Groq changes or deprecates its OpenAI-compatible API or the selected model, the free-tier quota/rate limits make the assistant unusable, the project moves to a hosting environment that requires a different provider/credential-management approach (for example a secret manager or gateway), the owner wants another provider or model, the backend needs multi-instance shared rate limiting, or a local-only/offline model is required instead of a cloud API.
