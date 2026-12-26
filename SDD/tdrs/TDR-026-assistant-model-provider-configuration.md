# TDR-026: AI assistant model and provider configuration with a free configurable default

- **Status:** Superseded by [TDR-036](TDR-036-assistant-model-provider-env-for-local-serve.md)
- **Date:** 2026-12-24
- **Related:** [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [PRD-055](../prds/PRD-055-ai-assistant-reply-language.md), [TDR-025](TDR-025-assistant-opencode-sdk-embedded-runtime.md), [TDR-017](TDR-017-local-only-deferred-hosting.md)
- **Sources:** Written choice answer recorded in [ANSWERS-2026-12-24-ai-assistant-tdrs.md](../open-questions/ANSWERS-2026-12-24-ai-assistant-tdrs.md) (Q2 option A)

## Context
The owner asked for a free model with the OpenCode SDK. OpenCode Console currently lists free chat models including `opencode/deepseek-v4.1-flash-free` and other free IDs, configured in OpenCode as `opencode/<model-id>`. The model lineup changes over time and credentials must not be hard-coded, so the model and provider are configuration rather than a code constant. [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md) requires a clear error and no silent fallback when the model is unavailable or its quota is exhausted.

## Options offered and your choice
**Question (2026-12-24, Q2):** What model/provider configuration does the assistant use?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Free default model `opencode/deepseek-v4.1-flash-free` from OpenCode Console, model/provider configurable via environment, no paid model as default | ✅ | ✅ |
| B | Pin `opencode/deepseek-v4.1-flash-free` as the only model in code | | |
| C | Another free OpenCode model | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-24.

## Decision
The assistant runs on a free OpenCode model by default, with the model/provider selected through backend environment configuration.

- Default configuration: `ASSISTANT_MODEL=opencode/deepseek-v4.1-flash-free`, using OpenCode Console as the provider via the OpenCode SDK host.
- The model ID (and any provider settings the SDK needs) is read from backend environment variables validated at startup like the existing configuration; changing the model requires only a configuration change, not a code change.
- OpenCode Console credentials/API key are supplied from the backend environment/secret configuration and are never committed to the repository or exposed to the frontend.
- The default remains a free model; choosing a different free or paid OpenCode model is an operational configuration change outside the feature.
- No automatic fallback to another model is implemented: unavailable model, exhausted quota, or authentication failure results in the error behavior of [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md) (clear error, user message kept, no action executed, no silent fixed reply).
- The assistant's reply language ([PRD-055](../prds/PRD-055-ai-assistant-reply-language.md)) is enforced through the agent instructions and is independent of the provider/model choice.
- When the configured model or its credentials are missing at startup, the assistant endpoints report the unavailable configuration error instead of crashing the backend or silently using another model.

## Options considered
### Option A: Free default, configurable via environment (chosen)
- Pros: Uses a truly free default; the model ID can follow OpenCode's changing free-model lineup or a future paid provider without code changes; credentials stay in environment configuration; tests can point at another configured model if needed.
- Cons: Behavior depends on a free external service with quotas and possible changes; a misconfigured environment produces assistant unavailability that must be handled clearly; must document the required env variables.

### Option B: Pin the free model in code
- Pros: Simplest; no model env variable to misconfigure.
- Cons: Changing model requires a code change and redeploy; cannot adapt when the free model is retired or when a different provider is configured.

### Option C: Another free OpenCode model
- Pros: Uses a different free model if it fits Arabic tool-calling better.
- Cons: Free models can be rate-limited or removed; pinning one without an env override has the same drawback as option B.

## Consequences
- Positive: Free by default; model and provider are swappable through environment; no paid dependency is introduced.
- Negative / trade-offs we accept: Availability, rate limits, and model quality depend on OpenCode Console's free tier; the free tier may require an OpenCode account/API key.
- Follow-ups: Add the assistant environment variables to `backend/.env.example` and the delivery runbook; error mapping in [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md); a manual live smoke check in [TDR-033](TDR-033-assistant-live-model-testing.md).

## Verification
- With the default environment configured with valid OpenCode credentials, a prompt produces an assistant reply using `opencode/deepseek-v4.1-flash-free`.
- Changing only the model environment variable changes the model used by the host without a code change.
- With missing credentials or an unavailable/quota-exhausted model, the endpoint returns the clear unavailable error, keeps the user message, and changes no data.
- Automated checks confirm the credentials are not present in frontend bundles or repository files.

## Revisit when
The free model is retired or rate limits make it unusable, a paid provider is approved for production, or OpenCode Console's free-tier terms change.
