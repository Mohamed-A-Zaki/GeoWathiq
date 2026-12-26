# TASK-089: Define the assistant tool catalog and authenticated loopback bridge

- **Status:** Done
- **Date:** 2026-12-25
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Build
- **Depends on:** [TASK-086](TASK-086-assistant-local-runtime-config-and-env.md), [TASK-087](TASK-087-assistant-supervised-local-opencode-runtime.md), [TASK-088](TASK-088-assistant-isolated-runtime-home-and-locked-down-agent.md)
- **Blocked by:** None
- **Sources:** [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-051](../prds/PRD-051-ai-assistant-task-and-question-scope.md), [PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md), [PRD-054](../prds/PRD-054-ai-assistant-shared-memory.md), [PRD-058](../prds/PRD-058-ai-assistant-action-logging-in-technical-logs.md), [TDR-035](../tdrs/TDR-035-assistant-tools-loopback-bridge.md), [TDR-037](../tdrs/TDR-037-assistant-locked-down-agent-local-serve.md), [ARCH-066](../ARCHITECTURE.md#arch-066), [ARCH-067](../ARCHITECTURE.md#arch-067), [answer](../open-questions/ANSWERS-2026-12-25-assistant-local-runtime-tasks.md)
- **Touches:** backend/src/modules/assistant/tools/assistant-tool-catalog.ts, backend/src/modules/assistant/agent/assistant-agent.allowlist.ts, backend/src/modules/assistant/tools/assistant-tool-bridge.ts, backend/src/modules/assistant/opencode/bridge/turn-token.service.ts, backend/src/modules/assistant/opencode/bridge/bridge-dispatcher.ts, backend/src/modules/assistant/opencode/bridge/bridge-listener.ts, backend/src/modules/assistant/assistant.module.ts, backend/test/assistant/tool-bridge/assistant-tool-catalog.spec.ts, backend/test/assistant/tool-bridge/turn-token.service.spec.ts, backend/test/assistant/tool-bridge/bridge-listener.spec.ts, backend/test/assistant/tool-bridge/assistant-tool-bridge.spec.ts, backend/test/assistant/tool-bridge/jest.config.json, backend/test/assistant/agent/assistant-agent.allowlist.spec.ts
- **Thread:** None
- **Issue:** [#197](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/197)

## What

Expose the 14 allowlisted GeoWathiq assistant tools through one code-owned catalog and an authenticated loopback bridge that executes the existing in-process handlers.

**Out of scope:** The OpenCode plugin and per-turn token issuance/revocation in the turn service ([TASK-090](TASK-090-assistant-opencode-tools-plugin-and-turn-token.md)); child runtime startup, isolation, and agent config delivery ([TASK-087](TASK-087-assistant-supervised-local-opencode-runtime.md), [TASK-088](TASK-088-assistant-isolated-runtime-home-and-locked-down-agent.md)); changing tool business rules, permissions, pending-action logic, memory logic, or services; adding confirm/cancel/execute tools or photo upload/removal; a public `/api/v1` route, OpenAPI entry, or MCP server; live-model verification ([TASK-091](TASK-091-assistant-live-model-tests-local-serve.md)).

## Why

[TDR-035](../tdrs/TDR-035-assistant-tools-loopback-bridge.md), [ARCH-066](../ARCHITECTURE.md#arch-066), and [ARCH-067](../ARCHITECTURE.md#arch-067) require tool handlers to stay in-process over the existing services while the separate local OpenCode server invokes them through a dedicated loopback-only bridge with a server-bound, short-lived, single-turn token and duplicate-callback protection. Today the tool allowlist, definitions, and handler map are assembled separately and the tool bridge is invoked only in-process by the embedded host, so there is no single catalog check, loopback listener, token binding, or duplicate execution guard for the external server.

## How

1. Add `backend/src/modules/assistant/tools/assistant-tool-catalog.ts` as the single code-owned catalog of exactly 14 tools: the 5 read tools (`list_assets`, `get_asset`, `list_categories`, `get_dashboard_indicators`, `list_map_assets`), the 7 write-proposal tools (`propose_asset_create`, `propose_asset_update`, `propose_asset_status_change`, `propose_asset_soft_delete`, `propose_category_create`, `propose_category_update`, `propose_category_delete`), and the 2 memory tools (`remember`, `forget`). Each entry carries its name, group, description, JSON input schema, and handler key; contain no confirm, cancel, execute, approve, bypass, or photo upload/removal tool. Keep the catalog free of NestJS, TypeORM, and database imports so the later plugin build can import it safely.
2. Derive `ASSISTANT_TOOL_ALLOWLIST` and its group types in `assistant-agent.allowlist.ts` from the catalog, and refactor `assistant-tool-bridge.ts` to build its handler map and model-facing definitions from the catalog plus the existing read, write-proposal, and memory handler factories/services. Fail fast at construction with a safe configuration error naming only the mismatched tool names when the catalog, allowlist, definitions, or handler map have missing, duplicate, or extra entries.
3. Preserve existing tool behavior in the catalog-backed bridge: handlers receive the server-derived `AssistantTurnToolContext` from `createAssistantTurnToolContext`, model-supplied identity/conversation override keys are stripped, handlers delegate to the existing `assets`, `categories`, `dashboard`, and assistant services, Viewer write proposals return the existing refusal without creating a pending action, write proposals never mutate data directly, and thrown/returned failures are normalized to safe error results without leaking secrets, SQL, provider payloads, or other users' data.
4. Add `backend/src/modules/assistant/opencode/bridge/turn-token.service.ts` as an in-memory single-turn token service: mint an unguessable token from `node:crypto` random bytes (at least 32 bytes, base64url), store only its SHA-256 hash and an immutable binding of acting user id, role, conversation id, OpenCode session id, turn id/tool context, catalog allowlist, issued time, and expiry, and expose issue, validate, revoke, and clear operations plus TTL bounded to the turn lifetime. Validation succeeds only for an existing, unexpired, unrevoked token; revocation/expiry immediately fails validation; tokens and hashes are never logged, persisted, or returned in list/diagnostic APIs.
5. Add `backend/src/modules/assistant/opencode/bridge/bridge-dispatcher.ts` to validate each bridge call (`token`, tool name, arguments object, call id) against a strict schema and payload size limit, validate the token through the token service, confirm the tool is in the token binding's allowlist, derive the handler context and identity exclusively from the server-side binding, and invoke the catalog-backed handler map. Cache results/errors per `(turnId, callId)` so a repeated or concurrent duplicate callback for the same turn and call executes once and returns the cached result; different call ids execute independently. Missing, invalid, expired, revoked, cross-user, cross-role, cross-conversation, cross-session, cross-turn, oversized, malformed, or non-allowlisted calls execute no handler and return a fixed safe error without echoing the token or arguments.
6. Add `backend/src/modules/assistant/opencode/bridge/bridge-listener.ts` as a dedicated `node:http` listener bound only to `127.0.0.1` on an ephemeral port, separate from the NestJS `/api/v1` routes and absent from Swagger/OpenAPI. Accept only the bridge request method/path/content type, verify the peer address is loopback and reject non-loopback requests, ignore cookies and end-user auth headers, enforce the body size limit before parsing, delegate to the dispatcher, and return safe JSON responses/errors. Expose its loopback URL for the child runtime and close it idempotently on module destroy/shutdown; while no active turn token is bound, bridge calls execute nothing.
7. Register the token service, dispatcher, and listener in `assistant.module.ts` with the existing service-backed tool handler map and export what [TASK-090](TASK-090-assistant-opencode-tools-plugin-and-turn-token.md) needs; do not add a public controller or OpenAPI decorator. Emit the structured assistant-source execution log entry required by [PRD-058](../prds/PRD-058-ai-assistant-action-logging-in-technical-logs.md) for dispatched tool executions with tool/outcome/acting context only, excluding tokens and secrets.
8. Add deterministic tests: catalog has exactly the 14 allowlisted names, matches allowlist/definitions/handler map, exposes no built-in or forbidden operation, and fails fast on drift; token service uses unpredictable random tokens, stores hashes only, and rejects missing, wrong, expired, revoked, reused-after-revoke, and mismatched user/role/conversation/session/turn tokens; dispatcher binds identity from the token even when arguments try `userId`/`role`/`conversationId` overrides, refuses Viewer write proposals with no pending action, returns safe errors without token/secret leakage, executes a duplicate `(turnId, callId)` once and returns the cached result, and dispatches different calls normally; listener binds loopback ephemeral port only, rejects non-loopback peers, oversized/malformed/non-JSON bodies, invalid/expired/revoked tokens, and unknown tools without executing anything, and is absent from the public routes/OpenAPI; module teardown clears tokens and closes the listener. Update existing tool-bridge and allowlist tests for the catalog source.
9. Run the tool-bridge, agent, and OpenCode Jest suites, backend type check, ESLint on changed files, Prettier check on changed files, and backend build; record the commands and results when implemented.

## Acceptance criteria

- **Given** the tool catalog, allowlist, agent definition, definitions, and handler map, **When** they are inspected at construction, **Then** they contain exactly the 14 allowlisted read, write-proposal, and memory tools, and any missing, extra, or duplicate entry fails fast with a safe error naming only the affected tool names.
- **Given** a valid unexpired current-turn token, **When** a bridge call names an allowlisted tool with valid arguments and a call id, **Then** the existing in-process handler executes with the server-derived context and the result is returned without moving business logic, SQL, or pending-action logic into the caller.
- **Given** a token that is missing, malformed, invalid, expired, revoked, or bound to another user, role, conversation, session, or turn, **When** the bridge receives a call, **Then** it returns a safe error, executes no handler, and never echoes the token or request arguments in the response or logs.
- **Given** a model-supplied argument that tries to override `userId`, `role`, `conversationId`, `turnId`, or `sessionId`, **When** the handler runs through the bridge, **Then** the override is ignored and identity/context come only from the token binding.
- **Given** a Viewer calls a write-proposal tool through the bridge, **When** the handler runs, **Then** it returns the existing refusal, creates no pending action, and changes no data.
- **Given** the same `(turnId, callId)` callback is delivered twice, including concurrently, **When** the dispatcher handles both, **Then** the handler executes exactly once and both callers receive the cached result; a different call id executes normally.
- **Given** the bridge listener, **When** it starts, **Then** it listens only on a loopback `127.0.0.1` ephemeral port, is not part of `/api/v1` or the OpenAPI document, rejects non-loopback peers and oversized/malformed/non-JSON bodies, and closes idempotently on shutdown while revoked/expired tokens execute nothing.
- **Given** a dispatched tool execution, **When** logs are inspected, **Then** one structured assistant-source log entry is emitted without any bridge token, API key, or secret.
- **Given** the changed files, **When** the targeted Jest suites, backend type check, ESLint, Prettier check, and backend build run, **Then** all pass.

## Blockers

None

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

## Spec changes

None

## Implementation record

- **Started:** 2026-12-26
- **Finished:** 2026-12-26
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| backend/src/modules/assistant/tools/assistant-tool-catalog.ts | Created | Single code-owned frozen catalog of the 14 allowlisted tools (5 read, 7 write-proposal, 2 memory) with name, group, description, input schema, and handler key; dependency-free for the later plugin build and free of built-in/forbidden/photo tools (How steps 1-2) |
| backend/src/modules/assistant/agent/assistant-agent.allowlist.ts | Modified | Derived group names/types and `ASSISTANT_TOOL_ALLOWLIST` from the catalog instead of a hand-written string list (How step 2) |
| backend/src/modules/assistant/tools/assistant-tool-bridge.ts | Modified | Validates the catalog, allowlist order, definitions, and handler map at construction with fail-fast errors naming only mismatched tools; builds definitions/tools from the catalog while preserving context binding, override stripping, safe error normalization, and existing handler delegation (How steps 2-3) |
| backend/src/modules/assistant/opencode/bridge/turn-token.service.ts | Created | In-memory single-turn token service with 32-byte base64url random tokens, SHA-256 hash-only keys, immutable user/role/conversation/session/turn/allowlist bindings, bounded TTL (default 5 min, max 15 min), issue/validate/revoke/clear/count, and module-destroy cleanup (How step 4) |
| backend/src/modules/assistant/opencode/bridge/bridge-dispatcher.ts | Created | Strict four-key request parser, body-size bound, token authorization, binding-derived context/allowlist, per-`(turnId, callId)` duplicate cache (max 512), fixed safe error shapes, and one structured assistant-source execution log entry per dispatched tool (How steps 5, 7) |
| backend/src/modules/assistant/opencode/bridge/bridge-listener.ts | Created | Dedicated `node:http` loopback-only listener (`127.0.0.1`, ephemeral port, `/internal/assistant/tools`), loopback peer check, JSON POST/content-type/body-size enforcement, ignored cookies/auth headers, safe JSON responses, idempotent close, and lifecycle hooks (How step 6) |
| backend/src/modules/assistant/assistant.module.ts | Modified | Registers and exports `AssistantTurnTokenService`, `AssistantBridgeDispatcher` (with `StructuredLogger` from validated config), and `AssistantBridgeListener`; no controller or OpenAPI route added (How step 7) |
| backend/test/assistant/tool-bridge/assistant-tool-catalog.spec.ts | Created | Catalog exactness, allowlist/agent/definition/handler-map alignment, forbidden/built-in exclusion, dependency boundary, and fail-fast drift/metadata tests (How step 8) |
| backend/test/assistant/tool-bridge/turn-token.service.spec.ts | Created | Random/hash-only token storage, full binding, TTL/expiry, revoke/replay, invalid input, subset allowlist, count/teardown, and no-leak tests (How step 8) |
| backend/test/assistant/tool-bridge/bridge-listener.spec.ts | Created | Dispatcher identity binding/override stripping, Viewer refusal with no pending action, duplicate/concurrent single execution, invalid/expired/revoked/oversized/non-allowlisted rejection, structured logging without secrets, listener loopback/method/path/content-type/size/peer/header checks, idempotent close, teardown clearing, and absence from `/api/v1`/OpenAPI (How step 8) |
| backend/test/assistant/tool-bridge/assistant-tool-bridge.spec.ts | Modified | Allowed the catalog relative import in the bridge boundary check; existing bridge tests still pass (How step 8) |
| backend/test/assistant/agent/assistant-agent.allowlist.spec.ts | Modified | Added assertions that group lists and the allowlist derive from the catalog and no tool names are hand-written in the allowlist source (How step 8) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the tool catalog, allowlist, agent definition, definitions, and handler map, When inspected at construction, Then they contain exactly the 14 allowlisted tools and any missing, extra, or duplicate entry fails fast naming only affected tool names | `assistant-tool-catalog.spec.ts > is exactly the 14 allowlisted read, write-proposal, and memory tools in order`; `> matches the allowlist, agent definition, bridge allowlist, definitions, and handler map`; `> contains no built-in host tool, confirm/cancel/execute/approve operation, or photo upload/removal tool`; `> fails fast at construction when the catalog drifts from the allowlist, naming only the affected tools`; `> fails fast when a catalog entry carries invalid metadata` | Pass |
| 2 | Given a valid current-turn token, When an allowlisted tool is called with valid arguments and call id, Then the existing in-process handler executes with server-derived context and returns the result | `bridge-listener.spec.ts > executes an allowlisted tool with identity and context derived only from the token binding`; `> dispatches a valid JSON POST and returns a safe JSON response using the token binding`; existing `assistant-tool-bridge.spec.ts` handler tests | Pass |
| 3 | Given a missing/malformed/invalid/expired/revoked/mismatched token, When a bridge call arrives, Then it returns a safe error, executes no handler, and never echoes the token or arguments | `turn-token.service.spec.ts > validates only existing, unexpired, unrevoked tokens and returns null otherwise`; `> retains distinct bindings for the same user across conversations, sessions, and turns`; `bridge-listener.spec.ts > refuses missing, malformed, invalid, expired, revoked, oversized, and non-allowlisted calls without executing handlers`; `> rejects unauthorized, expired, revoked, oversized, and non-allowlisted calls without executing handlers`; `> executes nothing and emits no execution log when there is no active turn token` | Pass |
| 4 | Given arguments trying to override `userId`, `role`, `conversationId`, `turnId`, or `sessionId`, When the handler runs, Then the override is ignored and identity/context come only from the token binding | `bridge-listener.spec.ts > executes an allowlisted tool with identity and context derived only from the token binding`; `> binds each token to its own user/role/conversation/session/turn and ignores argument overrides`; `> ignores cookies and end-user auth headers and never derives identity from them` | Pass |
| 5 | Given a Viewer calls a write-proposal tool through the bridge, When the handler runs, Then it returns the existing refusal, creates no pending action, and changes no data | `bridge-listener.spec.ts > refuses a Viewer write proposal with the existing refusal, no pending action, and no data service call` | Pass |
| 6 | Given the same `(turnId, callId)` callback delivered twice including concurrently, When dispatched, Then the handler executes once and both receive the cached result; a different call id executes normally | `bridge-listener.spec.ts > executes a duplicate concurrent (turnId, callId) once, caches the result, and runs different calls independently`; `> bounds the duplicate-result cache to the configured maximum` | Pass |
| 7 | Given the bridge listener, When it starts, Then it listens only on loopback `127.0.0.1` ephemeral port, is absent from `/api/v1`/OpenAPI, rejects non-loopback peers and oversized/malformed/non-JSON bodies, closes idempotently, and revoked/expired tokens execute nothing | `bridge-listener.spec.ts > binds only loopback 127.0.0.1 on an ephemeral port at the internal bridge path`; `> rejects non-loopback peers without dispatching anything`; `> rejects wrong methods, wrong paths, and unsupported content types without dispatch`; `> rejects malformed and non-JSON bodies with safe errors and no handler execution`; `> enforces the body size limit before parsing, including chunked bodies`; `> closes idempotently, rejects requests after close, and supports lifecycle hooks`; `> clears active tokens, cached results, and closes the listener on module teardown`; `> is absent from public /api/v1 controllers and the OpenAPI surface` | Pass |
| 8 | Given a dispatched tool execution, When logs are inspected, Then one structured assistant-source entry is emitted without any bridge token, API key, or secret | `bridge-listener.spec.ts > logs one success entry for each dispatched tool execution without the token or arguments`; `> normalizes thrown handler failures and logs one assistant-source entry without secrets`; `assistant-tool-catalog.spec.ts > stays free of NestJS, TypeORM, database, and Node-only imports for the plugin build` | Pass |
| 9 | Given the changed files, When the targeted Jest suites, backend type check, ESLint, Prettier check, and backend build run, Then all pass | Commands below: tool-bridge Jest 4 suites / 44 tests passed; agent Jest 3 suites / 14 tests passed; OpenCode Jest 4 suites / 55 tests passed; TypeScript no-emit passed; ESLint passed; Prettier check passed; Nest build passed | Pass |

Commands run (from `backend/` unless noted):
- `node --experimental-vm-modules node_modules/jest/bin/jest.js --config test/assistant/tool-bridge/jest.config.json --runInBand` : 4 suites / 44 tests passed (`assistant-tool-catalog.spec.ts`, `turn-token.service.spec.ts`, `bridge-listener.spec.ts`, `assistant-tool-bridge.spec.ts`).
- `node --experimental-vm-modules node_modules/jest/bin/jest.js --config test/assistant/agent/jest.config.json --runInBand` : 3 suites / 14 tests passed.
- `node --experimental-vm-modules node_modules/jest/bin/jest.js --config test/assistant/opencode/jest.config.json --runInBand` : 4 suites / 55 tests passed, including the real installed `opencode.exe` integration test.
- `node node_modules/typescript/bin/tsc --noEmit -p tsconfig.json` : passed.
- `node node_modules/eslint/bin/eslint.js src/modules/assistant/tools/assistant-tool-catalog.ts src/modules/assistant/agent/assistant-agent.allowlist.ts src/modules/assistant/tools/assistant-tool-bridge.ts src/modules/assistant/opencode/bridge/turn-token.service.ts src/modules/assistant/opencode/bridge/bridge-dispatcher.ts src/modules/assistant/opencode/bridge/bridge-listener.ts src/modules/assistant/assistant.module.ts test/assistant/tool-bridge/assistant-tool-catalog.spec.ts test/assistant/tool-bridge/turn-token.service.spec.ts test/assistant/tool-bridge/bridge-listener.spec.ts test/assistant/tool-bridge/assistant-tool-bridge.spec.ts test/assistant/agent/assistant-agent.allowlist.spec.ts` : passed (0 errors, 0 warnings).
- `node node_modules/prettier/bin/prettier.cjs --check <same changed files>` : passed.
- `node node_modules/@nestjs/cli/bin/nest.js build` : passed.

### Deviations
- The catalog, token service, dispatcher, and listener were added under the exact paths in `Touches`; the existing `assistant-tool-bridge.spec.ts` boundary check was widened only for the new `./assistant-tool-catalog` relative import.
- `AssistantBridgeDispatcher` returns tool-level failures as HTTP 200 with the bridge envelope `{ ok: true, result: { ok: false, error: { code, message } } }` after bridge error normalization, while invalid request/token/tool calls return the fixed non-200 error envelopes. Both forms are safe and never echo tokens or arguments.
- The listener exposes a small `maxBodyBytes` and `isLoopbackPeer` constructor seam for deterministic tests; production uses the fixed 64 KiB limit and `isLoopbackAddress`.
- `backend/test/assistant/tool-bridge/jest.config.json` needed no change because its existing `testRegex` already collects the new specs.
- `TASK-090` will supply the plugin artifact and call the now-exported token service/dispatcher/listener from the turn service and runtime configuration.

### Follow-ups
- [TASK-090](TASK-090-assistant-opencode-tools-plugin-and-turn-token.md) remains `Ready`: emit the OpenCode tools plugin artifact, wire the bridge URL into the isolated child config, and issue/revoke per-turn tokens in the turn service.
- [TASK-091](TASK-091-assistant-live-model-tests-local-serve.md) remains `Blocked` on external provider HTTP 429 `provider.free-limit` and a working `ASSISTANT_API_KEY`/quota; no live-model tool loop was verified in this task.
