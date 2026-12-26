# TDR-039: Local OpenCode server resolves assistant model access without a backend API key

- **Status:** Superseded by [TDR-040](TDR-040-assistant-groq-direct-openai-compatible-runtime.md)
- **Date:** 2026-12-26
- **Related:** [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [PRD-055](../prds/PRD-055-ai-assistant-reply-language.md), [TDR-017](TDR-017-local-only-deferred-hosting.md), [TDR-026](TDR-026-assistant-model-provider-configuration.md), [TDR-034](TDR-034-assistant-local-opencode-serve-runtime.md), [TDR-035](TDR-035-assistant-tools-loopback-bridge.md), [TDR-036](TDR-036-assistant-model-provider-env-for-local-serve.md), [TDR-037](TDR-037-assistant-locked-down-agent-local-serve.md), [TDR-038](TDR-038-assistant-live-model-testing-local-serve.md), [ARCH-068](../ARCHITECTURE.md#arch-068), [ARCH-070](../ARCHITECTURE.md#arch-070)
- **Sources:** Written choice answer recorded in [ANSWERS-2026-12-26-assistant-local-opencode-credential-source.md](../open-questions/ANSWERS-2026-12-26-assistant-local-opencode-credential-source.md) (Q1 option A); supersedes [TDR-036](TDR-036-assistant-model-provider-env-for-local-serve.md)
- **Supersedes:** [TDR-036](TDR-036-assistant-model-provider-env-for-local-serve.md)

## Context
[TDR-036](TDR-036-assistant-model-provider-env-for-local-serve.md) moved the assistant runtime to a backend-supervised local `opencode serve` child but kept the model and `ASSISTANT_API_KEY` coming from `backend/.env`; the backend injected the key into the generated `opencode.json` as `providers.opencode.settings.apiKey`. That credential path did not work on the owner's machine: the live probe returned HTTP 503 `ASSISTANT_UNAVAILABLE` after the provider free-limit HTTP 429, while the locally installed OpenCode CLI runs the same default free model successfully. On 2026-12-26 the technical owner confirmed the intended local runtime is OpenCode (not OpenWhispr) and chose in writing to switch the model-access path to the local OpenCode runtime behavior with no env `ASSISTANT_API_KEY` sent (Q1 option A in [the answer record](../open-questions/ANSWERS-2026-12-26-assistant-local-opencode-credential-source.md)). A 2026-12-26 probe also showed `opencode run --standalone -m opencode/deepseek-v4.1-flash-free` returning `ok` with isolated empty `HOME`/`XDG_*`/`OPENCODE_TEST_HOME` and project config disabled, without any API key or local auth file.

## Options offered and your choice

### Q1 (2026-12-26): Credential/model-access source for the supervised local OpenCode server

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Yes — record the decision and proceed: revisit [TDR-036](TDR-036-assistant-model-provider-env-for-local-serve.md), supersede option B so the supervised `opencode serve` works the same way the local `opencode` CLI does (no env `ASSISTANT_API_KEY` sent), then update [TASK-091](../tasks/TASK-091-assistant-live-model-tests-local-serve.md) and run the live tests | ✅ | ✅ |
| B | No — keep the env API key path ([TDR-036](TDR-036-assistant-model-provider-env-for-local-serve.md) option B) and wait for a working key/quota | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner on 2026-12-26 in a structured choice prompt in the OpenCode session (see [the answer record](../open-questions/ANSWERS-2026-12-26-assistant-local-opencode-credential-source.md)).

## Decision
The supervised local `opencode serve` child resolves assistant model access through OpenCode's own built-in default behavior; the backend does not read, store, or send a provider API key.

- **Model selection:** `ASSISTANT_MODEL` remains the single backend model setting, default `opencode/deepseek-v4.1-flash-free` with the `opencode/` provider prefix. An explicit `<provider>/<model>[#variant]` value is still validated; blank or absent uses the default. Changing the model remains an environment-only change. No model fallback exists.
- **No backend API key:** `ASSISTANT_API_KEY` is no longer part of the validated assistant configuration, is not required, is not read from the environment, and is not passed to the child through process environment, arguments, or generated config. The generated isolated `opencode.json` contains no `providers`/API-key block. An old `ASSISTANT_API_KEY` line left in an untracked `.env` is ignored.
- **Isolation preserved:** The child keeps the backend-owned isolated OpenCode runtime home and dedicated workspace of [TDR-037](TDR-037-assistant-locked-down-agent-local-serve.md) and [ARCH-068](../ARCHITECTURE.md#arch-068) (minimal allowlisted environment, no user global config/plugins/MCP/agent loaded or modified). The child uses OpenCode's built-in default behavior inside that isolated home; no local auth file or global account state is copied, linked, or required by the backend.
- **No silent fallback or fake reply:** If the configured model is unavailable, quota-limited, unauthorized, the `opencode` executable is missing/incompatible, or the child/plugin fails to start, assistant endpoints return the unavailable behavior of [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md) without crashing the rest of the backend; the user message is kept and no action executes. Startup validation still rejects a malformed explicit `ASSISTANT_MODEL` by reporting the assistant unconfigured rather than crashing the backend; there is no credential-presence startup check because the backend holds no credential.
- **No secret exposure:** Since no API key is read by the backend assistant path, no key can appear in logs, SSE events, errors, OpenAPI documents, generated config, or model-visible prompts. The bridge per-turn token rules of [TDR-035](TDR-035-assistant-tools-loopback-bridge.md) are unchanged.
- **Documentation and tests:** `backend/.env.example`, the local trial runbook, and live-test docs describe `ASSISTANT_MODEL`, optional runtime paths, and the absence of `ASSISTANT_API_KEY`; deterministic tests assert the generated config has no provider/API-key block and that missing/blank API keys do not configure or break the assistant; live tests prove a real turn through the supervised server without any API key.

## Options considered
### Option A of Q1: Use OpenCode's own model access from the isolated runtime home, no backend API key (chosen)
- Pros: matches the observed working local `opencode` path and the owner's original intent; removes the failing `ASSISTANT_API_KEY` dependency and the 429 path from the backend; no secret has to be delivered to a child process; keeps the isolated config/agent/workspace security posture; the isolated-home probe succeeded with the same free model.
- Cons: model availability still depends on OpenCode's free-tier quota/network/installed executable and can change outside GeoWathiq; behavior can differ across OpenCode versions; no explicit backend credential override for a paid/hosted provider exists without a future decision; the child still needs a compatible local `opencode` executable on `PATH` or `ASSISTANT_OPENCODE_BIN`.

### Option B of Q1: Keep backend env `ASSISTANT_API_KEY` (rejected, superseded)
- Pros: explicit backend-controlled credential; works for environments that have a valid key with available quota; no dependence on OpenCode's default credential behavior.
- Cons: the configured key/model path returned HTTP 429 `provider.free-limit` and the live probe failed with HTTP 503 `ASSISTANT_UNAVAILABLE` on the owner's machine; requires managing and delivering a secret to the child; diverged from the working local OpenCode CLI behavior.
- Why not: the owner chose to switch to the working local OpenCode path on 2026-12-26.

### Option C of Q1: Not decided yet
- Pros: no change until more evidence exists.
- Cons: keeps live verification blocked and the assistant failing on the owner's machine.
- Why not: the owner decided option A.

## Consequences
- Positive: the backend no longer requires or handles `ASSISTANT_API_KEY`; the supervised local server uses the same model-access behavior that works with the local CLI; isolation, locked-down agent, bridge authentication, error mapping, and no-fallback rules stay intact; live verification can be attempted without a provider key.
- Negative / trade-offs we accept: availability depends on the installed OpenCode executable and its free-tier/model access; a future paid/hosted provider or explicit API-key override would need a new decision; the previously configured key path is retired rather than kept as an automatic fallback.
- Follow-ups: implement the config/runtime/test/env-example change in a Fix task ([TASK-092](../tasks/TASK-092-assistant-local-opencode-model-access-fix.md)); update [TASK-091](../tasks/TASK-091-assistant-live-model-tests-local-serve.md) and the live Playwright prerequisites to drop the `ASSISTANT_API_KEY` requirement; run the real live suites and record honest pass/fail evidence; update [ARCHITECTURE.md](../ARCHITECTURE.md) ([ARCH-070](../ARCHITECTURE.md#arch-070) superseding [ARCH-069](../ARCHITECTURE.md#arch-069)).

## Verification
- With `ASSISTANT_MODEL` at its default and no `ASSISTANT_API_KEY` in the backend environment or child env/config, a prompt through the supervised local `opencode serve` returns a real model reply (verified by the live suites of [TASK-091](../tasks/TASK-091-assistant-live-model-tests-local-serve.md)); the generated runtime `opencode.json` contains no `providers` block or API key.
- Deterministic tests show the assistant is configured with a valid model and no API key, a blank/absent API key does not block startup or assistant configuration, an explicit malformed `ASSISTANT_MODEL` still yields the unavailable/deconfigured behavior without echoing the model value, and no assistant error/log/config contains a key.
- Live failure behavior still matches [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md) with no fallback model, no fake reply, and no orphaned child; the child remains in the isolated runtime home with no global config/account modification.
- Changing only `ASSISTANT_MODEL` changes the requested model without a code change.

## Revisit when
The free default model is retired or unavailable, the owner wants an explicit paid/hosted provider credential or API-key override, OpenCode changes its default credential resolution so an isolated home no longer works, or deployment requires backend-managed secrets instead of local OpenCode behavior.
