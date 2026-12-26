# TDR-036: Local OpenCode server takes the assistant model and API key from backend environment configuration

- **Status:** Superseded by [TDR-039](TDR-039-assistant-local-opencode-model-access.md)
- **Date:** 2026-12-25
- **Related:** [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [PRD-055](../prds/PRD-055-ai-assistant-reply-language.md), [TDR-017](TDR-017-local-only-deferred-hosting.md), [TDR-025](TDR-025-assistant-opencode-sdk-embedded-runtime.md), [TDR-026](TDR-026-assistant-model-provider-configuration.md), [TDR-034](TDR-034-assistant-local-opencode-serve-runtime.md), [TDR-037](TDR-037-assistant-locked-down-agent-local-serve.md), [TDR-038](TDR-038-assistant-live-model-testing-local-serve.md), [TDR-039](TDR-039-assistant-local-opencode-model-access.md)
- **Sources:** Written choice answers recorded in [ANSWERS-2026-12-25-assistant-local-opencode-runtime.md](../open-questions/ANSWERS-2026-12-25-assistant-local-opencode-runtime.md) (Q4 option B) and [ANSWERS-2026-12-24-ai-assistant-tdrs.md](../open-questions/ANSWERS-2026-12-24-ai-assistant-tdrs.md) (Q2 option A, carried forward)
- **Supersedes:** [TDR-026](TDR-026-assistant-model-provider-configuration.md)

## Context
The assistant's model and provider configuration was approved in [TDR-026](TDR-026-assistant-model-provider-configuration.md): a free default model `opencode/deepseek-v4.1-flash-free`, configurable through backend environment variables, with OpenCode Console credentials supplied from the backend environment/secret configuration and no silent fallback. With the runtime moving to a backend-supervised local `opencode serve` ([TDR-034](TDR-034-assistant-local-opencode-serve-runtime.md)), the model and credentials must be delivered to the child server process.

On 2026-12-25 the technical owner was offered the local OpenCode account/config for the child server as the recommended option, with the warning that keeping the current env API key path may still hit the limits observed in the diagnosis. The owner chose to keep the current environment configuration (model and API key from `backend/.env`) as the source for the local server ([Q4 in the 2026-12-25 answers](../open-questions/ANSWERS-2026-12-25-assistant-local-opencode-runtime.md) option B). The diagnosis facts remain part of this record:

- `backend/.env` currently sets `ASSISTANT_MODEL=deepseek-v4.1-flash-free` without the `opencode/` prefix, which produced HTTP 402 `provider.quota` ("balance is empty").
- With the correct prefix `opencode/deepseek-v4.1-flash-free`, the embedded SDK host using the API key returned HTTP 429 `provider.free-limit` ("Free usage limit reached"), including when the provider block was removed.
- The local standalone CLI with the local runtime returned `ok` for the same model.

## Options offered and your choice

### Q4 (2026-12-25): Where does `opencode serve` take the model and authentication from?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Use the local OpenCode account/config as-is (the same one that makes the CLI work), keep `ASSISTANT_MODEL` selecting the model, and do not send `ASSISTANT_API_KEY` to the server | ✅ | |
| B | Keep sending the model and API key from `backend/.env` as in [TDR-026](TDR-026-assistant-model-provider-configuration.md) | | ✅ |
| C | Hybrid: local account by default with an env override for key/provider | | |
| D | Not decided yet | | |

**Outcome:** Approved: option B chosen on 2026-12-25. The owner was informed in the option text that the current diagnosis returned HTTP 429 `provider.free-limit` with the API-key path. The free default model and environment-configurable model/provider decisions from the 2026-12-24 Q2 option A are carried forward.

## Decision
The backend configures the supervised local `opencode serve` child process with the assistant model and API key from backend environment configuration, not from the user's local OpenCode account or global config.

- **Model:** the default remains `ASSISTANT_MODEL=opencode/deepseek-v4.1-flash-free` (with the `opencode/` provider prefix; the current unprefixed value in `backend/.env` is a configuration error to be corrected in the implementation task). Changing the model remains an environment-only change and requires no code change.
- **Provider and API key:** `ASSISTANT_API_KEY` (and any provider settings the OpenCode config accepts) is read from the backend environment/secret configuration and supplied by the backend to the spawned `opencode serve` child through its process environment / config content, replacing the previous in-SDK provider settings. The key is never committed, logged, returned to the frontend, or placed in prompt/model-visible text.
- **No local account dependency:** the child server must not rely on, require, or modify the user's global OpenCode auth/config (`~/.config/opencode`, `~/.local/share/opencode` auth) for the assistant's model or credentials. The backend-owned configuration passed to the child is the authority for model/provider/credentials.
- **Single host authority:** the model identifier used for session creation and the provider credential configuration come from the same validated backend assistant config; the child process is started with that configuration so session-level and server-level model selections cannot drift.
- **Validation at startup:** missing or malformed assistant model/credential configuration is detected when the assistant config is validated/loaded; assistant endpoints then report the unavailable configuration error behavior of [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md) instead of crashing the backend or silently choosing another model.
- **No fallback:** there is no automatic fallback to the local account, to another model, or to a fixed reply when the configured model is unavailable, quota-exhausted, or unauthorized. Error mapping follows [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md) and the error-handling rules of [TDR-034](TDR-034-assistant-local-opencode-serve-runtime.md) (user message kept, no action executed).
- **Known risk and honest verification:** the diagnosis showed the API-key path failing with HTTP 429 `provider.free-limit` in the embedded host. The implementation must verify a real turn through the supervised `opencode serve` with this env configuration. If it still returns 429/quota failure, the live verification is recorded as failed and the credential-source decision is revisited with a new decision/task; no hidden switch to the local account is added without that decision.
- **Documentation:** the assistant environment variables (`ASSISTANT_MODEL`, `ASSISTANT_API_KEY`) and the corrected prefixed example are documented in `backend/.env.example` and the delivery runbook.

## Options considered
### Option B of Q4: Keep backend environment model and API key (chosen)
- Pros: preserves the approved [TDR-026](TDR-026-assistant-model-provider-configuration.md) contract and deployment model; the child server gets an explicit, backend-controlled credential; nothing depends on the developer's local OpenCode account; tests and different environments can point at another configured model/key; no global OpenCode config is touched.
- Cons: the diagnosis already showed HTTP 429 `provider.free-limit` with this key/model path; behavior depends on OpenCode Console quotas and the fast-changing free lineup; a misconfigured `.env` yields assistant unavailability; live verification may fail until quota/account handled; the key must be securely passed to the child process.

### Option A of Q4: Use the local OpenCode account/config
- Pros: follows the working local CLI path observed on 2026-12-25; no provider key needs to be passed from the backend; matches the user's original observation that local OpenCode works.
- Cons: makes the assistant depend on the machine's local OpenCode login/config state; different per developer machine and not reproducible for future deployments ([TDR-017](TDR-017-local-only-deferred-hosting.md)); conflicts with the approved no-global-config posture of [TDR-025](TDR-025-assistant-opencode-sdk-embedded-runtime.md); local config changes outside GeoWathiq could change assistant behavior; a bundled/child server may not read the same local session as the desktop app.
- Why not: the owner chose to keep explicit backend environment configuration instead of coupling the assistant to local account state.

### Option C of Q4: Hybrid local default with env override
- Pros: works out of the box on a developer machine and still allows an explicit key/model override for tests or deployments.
- Cons: two credential sources and two failure modes; ambiguous which source a turn used; harder to reproduce and test; still requires reading whatever local state OpenCode uses; more config surface than the current requirement.
- Why not: the owner chose one explicit source (backend env) now; a hybrid can be revisited if deployment needs it.

## Consequences
- Positive: model, provider, and credentials remain explicit backend configuration; the spawned server receives a complete config and does not depend on local user state; the `.env.example` and startup validation give a clear setup path; behavior matches the approved error policy.
- Negative / trade-offs we accept: the assistant remains exposed to the API-key path's quota limits (HTTP 429 risk proven on 2026-12-25); the current unprefixed `.env` value must be corrected operationally; the API key must be passed to a child process environment and handled carefully; live tests may fail until credentials/quota are valid.
- Follow-ups: correct `ASSISTANT_MODEL` in `backend/.env` and `backend/.env.example` to the prefixed value in the implementation task; task verification must include a real live turn and record the outcome; if 429 persists, open a new decision question about credential source (local account vs paid/quota model) rather than silently changing source.

## Verification
- With the default environment configured, a prompt through the supervised local server produces a reply using `opencode/deepseek-v4.1-flash-free`; changing only `ASSISTANT_MODEL` changes the model used without a code change.
- The child `opencode serve` process is started with the backend-provided model/provider/API key; no assistant behavior depends on the user's global OpenCode auth/config (a test or check with a clean/absent local OpenCode login proves the child still receives its backend config).
- Missing or invalid assistant model/credential config yields the [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md) unavailable error at the assistant endpoints while other API endpoints keep working; no fallback model or fixed reply is used.
- Automated checks confirm the API key is absent from frontend bundles, repository files, logs, OpenAPI documents, and model-visible prompt content.
- The implementation record states the live result honestly: if the env API-key path still returns 429, the result is recorded as a failed live verification and the revisit path is triggered.

## Revisit when
The free model is retired or the env API-key path stays rate-limited/unusable (HTTP 429 `provider.free-limit` persists), a paid provider or quota is approved, the owner decides to use the local OpenCode account/credential source, or a hosted deployment requires a different secret-delivery mechanism.
