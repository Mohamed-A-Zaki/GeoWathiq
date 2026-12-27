# Owner answer - AI assistant direct Groq Cloud runtime - 2026-12-26

- **Status:** Recorded (decisions [TDR-040](../tdrs/TDR-040-assistant-groq-direct-openai-compatible-runtime.md), [TDR-041](../tdrs/TDR-041-assistant-in-process-function-calling-tools.md), [TDR-042](../tdrs/TDR-042-assistant-backend-owned-locked-down-agent-groq.md), and [TDR-043](../tdrs/TDR-043-assistant-live-model-testing-groq-direct.md) approved; downstream architecture and task plan synced: [ARCH-071](../ARCHITECTURE.md#arch-071) to [ARCH-076](../ARCHITECTURE.md#arch-076), [TASK-093](../tasks/TASK-093-assistant-direct-groq-runtime-swap.md) added as `Ready`, [TASK-092](../tasks/TASK-092-assistant-local-opencode-model-access-fix.md) `Superseded by TASK-093`, and [TASK-091](../tasks/TASK-091-assistant-live-model-tests-local-serve.md)/[TASK-082](../tasks/TASK-082-assistant-e2e-ui-mechanics.md) updated)
- **Date:** 2026-12-26
- **Answered by:** Technical owner (project owner in the OpenCode session)
- **Channel:** Written choices in a structured choice prompt in the OpenCode session, after the owner asked to switch the assistant model to Groq Cloud through its OpenAI-compatible API and use a free OpenAI GPT OSS model
- **Related:** [FEAT-005](../features/FEAT-005-ai-assistant.md), [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-051](../prds/PRD-051-ai-assistant-task-and-question-scope.md), [PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md), [PRD-053](../prds/PRD-053-ai-assistant-per-user-chats-page.md), [PRD-054](../prds/PRD-054-ai-assistant-shared-memory.md), [PRD-055](../prds/PRD-055-ai-assistant-reply-language.md), [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [PRD-058](../prds/PRD-058-ai-assistant-action-logging-in-technical-logs.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md), [TDR-029](../tdrs/TDR-029-assistant-postgres-source-of-truth.md), [TDR-034](../tdrs/TDR-034-assistant-local-opencode-serve-runtime.md), [TDR-035](../tdrs/TDR-035-assistant-tools-loopback-bridge.md), [TDR-037](../tdrs/TDR-037-assistant-locked-down-agent-local-serve.md), [TDR-038](../tdrs/TDR-038-assistant-live-model-testing-local-serve.md), [TDR-039](../tdrs/TDR-039-assistant-local-opencode-model-access.md), [TDR-040](../tdrs/TDR-040-assistant-groq-direct-openai-compatible-runtime.md), [TDR-041](../tdrs/TDR-041-assistant-in-process-function-calling-tools.md), [TDR-042](../tdrs/TDR-042-assistant-backend-owned-locked-down-agent-groq.md), [TDR-043](../tdrs/TDR-043-assistant-live-model-testing-groq-direct.md), [ARCHITECTURE.md](../ARCHITECTURE.md), [TASK-082](../tasks/TASK-082-assistant-e2e-ui-mechanics.md), [TASK-091](../tasks/TASK-091-assistant-live-model-tests-local-serve.md), [TASK-092](../tasks/TASK-092-assistant-local-opencode-model-access-fix.md), [TASK-093](../tasks/TASK-093-assistant-direct-groq-runtime-swap.md)
- **Baseline:** v2

> A recommendation is not a decision. The answers below are the technical owner's written choices. They change the approved local OpenCode runtime and credential-source decisions ([TDR-034](../tdrs/TDR-034-assistant-local-opencode-serve-runtime.md), [TDR-035](../tdrs/TDR-035-assistant-tools-loopback-bridge.md), [TDR-037](../tdrs/TDR-037-assistant-locked-down-agent-local-serve.md), [TDR-038](../tdrs/TDR-038-assistant-live-model-testing-local-serve.md), [TDR-039](../tdrs/TDR-039-assistant-local-opencode-model-access.md)), so new TDRs are written and the old ones are marked superseded before code changes are planned. This also supersedes the earlier 2026-12-26 credential-source answer recorded in [ANSWERS-2026-12-26-assistant-local-opencode-credential-source.md](ANSWERS-2026-12-26-assistant-local-opencode-credential-source.md).

## Reported change

The owner asked to use Groq Cloud through its OpenAI-compatible API with a free OpenAI GPT OSS model instead of the local OpenCode model path. The owner pointed to the Groq OpenAI-compatibility documentation (`https://console.groq.com/docs/openai`) and described the model as a free GPT-family model from OpenAI on Groq.

## Evidence from the Groq documentation (fetched 2026-12-26)

- Groq Cloud exposes an OpenAI-compatible API under the base URL `https://api.groq.com/openai/v1`; requests authenticate with a Groq API key, and Groq's OpenAI-compatible chat completions endpoint is `POST /openai/v1/chat/completions` with an OpenAI-style `model`, `messages`, `tools`, and streaming request shape.
- The self-serve Groq model list showed `openai/gpt-oss-120b` as the featured OpenAI open-weight model, with `openai/gpt-oss-20b` also listed; the Llama models shown were marked Enterprise/contact-sales.
- Groq's docs state that OpenCode uses the Groq provider through a Groq API key; that is not the route chosen below.
- No live Groq request has been made yet; the owner will add the Groq API key to `backend/.env` directly.

## Questions

1. Which Groq Cloud model should the assistant use?
2. How should the backend connect to Groq?
3. What environment variable name in `backend/.env` holds the Groq API key? (The owner adds the value directly; the key is never requested or printed in chat.)

## Options offered and your choice

### Q1 - Groq model

**Question (Arabic original, with option labels as shown to the owner):** نستخدم أنهي موديل من Groq Cloud؟

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | `openai/gpt-oss-120b` — featured OpenAI open-weight model on Groq, strongest on the production list, free/cheap according to the Groq plan | ✅ | ✅ |
| B | `openai/gpt-oss-20b` — faster and lighter, lower quality and cost | | |
| C | Another Groq model — enter the exact model ID from the Groq Models page | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner on 2026-12-26 in the structured choice prompt.

### Q2 - How the backend connects to Groq

**Question (Arabic original, with option labels as shown to the owner):** إزاي نربط Groq بالـ backend؟

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | OpenCode + custom Groq provider — keep the isolated local `opencode serve` runtime ([TDR-034](../tdrs/TDR-034-assistant-local-opencode-serve-runtime.md)/[TDR-035](../tdrs/TDR-035-assistant-tools-loopback-bridge.md)/[TDR-037](../tdrs/TDR-037-assistant-locked-down-agent-local-serve.md)) and add a custom OpenAI-compatible `groq` provider to the isolated `opencode.json` with base URL `https://api.groq.com/openai/v1` and the key from the backend environment, without changing the agent/bridge | ✅ | |
| B | OpenCode built-in Groq provider — rely on OpenCode's native Groq support with a provider-prefixed model name and pass the key to the child | | |
| C | Call Groq directly from the backend — drop OpenCode and call the OpenAI-compatible API directly; a larger architectural change that retires [TDR-034](../tdrs/TDR-034-assistant-local-opencode-serve-runtime.md)/[TDR-035](../tdrs/TDR-035-assistant-tools-loopback-bridge.md)/[TDR-037](../tdrs/TDR-037-assistant-locked-down-agent-local-serve.md) and rewires tools and memory | | ✅ |
| D | Not decided yet | | |

**Outcome:** Approved: option C chosen in writing by the technical owner on 2026-12-26 in the structured choice prompt.

### Q3 - Groq API key environment variable name

**Question (Arabic original, with option labels as shown to the owner):** مفتاح Groq هيتقرأ من backend/.env باسم إيه؟ (انت اللي هتحطه في الملف، مش هطلبه في الشات)

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | `GROQ_API_KEY` — clear Groq-specific name; the backend validates it is present at runtime and never logs or exposes it | ✅ | ✅ |
| B | `ASSISTANT_API_KEY` — reuse the old name already present in `backend/.env` and treat its current value as the Groq key | | |
| C | Another name — enter the required environment variable name | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner on 2026-12-26 in the structured choice prompt.

## Triage

- Not a code defect: the backend currently follows the approved local OpenCode runtime and credential decisions ([TDR-034](../tdrs/TDR-034-assistant-local-opencode-serve-runtime.md), [TDR-035](../tdrs/TDR-035-assistant-tools-loopback-bridge.md), [TDR-037](../tdrs/TDR-037-assistant-locked-down-agent-local-serve.md), [TDR-039](../tdrs/TDR-039-assistant-local-opencode-model-access.md)); the requested model source is a new technical direction.
- Route: new approved decisions [TDR-040](../tdrs/TDR-040-assistant-groq-direct-openai-compatible-runtime.md) (direct Groq OpenAI-compatible runtime and configuration), [TDR-041](../tdrs/TDR-041-assistant-in-process-function-calling-tools.md) (in-process tools through OpenAI-compatible function calling), [TDR-042](../tdrs/TDR-042-assistant-backend-owned-locked-down-agent-groq.md) (locked-down agent definition applied by the backend), and [TDR-043](../tdrs/TDR-043-assistant-live-model-testing-groq-direct.md) (live-model tests against direct Groq); supersede the affected local OpenCode decisions and architecture rules; replace the obsolete credential Fix task with a new runtime-swap task; re-plan live verification.

## Recorded outcomes

- [TDR-040](../tdrs/TDR-040-assistant-groq-direct-openai-compatible-runtime.md) supersedes [TDR-034](../tdrs/TDR-034-assistant-local-opencode-serve-runtime.md) and [TDR-039](../tdrs/TDR-039-assistant-local-opencode-model-access.md): the backend calls Groq Cloud directly at `https://api.groq.com/openai/v1` using `ASSISTANT_MODEL` (default `openai/gpt-oss-120b`) and `GROQ_API_KEY` from validated backend configuration; no OpenCode process, CLI, or client package; no fallback model.
- [TDR-041](../tdrs/TDR-041-assistant-in-process-function-calling-tools.md) supersedes [TDR-035](../tdrs/TDR-035-assistant-tools-loopback-bridge.md): GeoWathiq tools stay in-process NestJS handlers under `modules/assistant/tools/` and are offered to the model through OpenAI-compatible function calling; the loopback bridge listener, bridge plugin, and per-turn bridge tokens are retired.
- [TDR-042](../tdrs/TDR-042-assistant-backend-owned-locked-down-agent-groq.md) supersedes [TDR-037](../tdrs/TDR-037-assistant-locked-down-agent-local-serve.md): the code-owned `assistant` agent instructions and tool allowlist under `modules/assistant/agent/` are applied server-side to every Groq request; no child server, isolated OpenCode home, or workspace exists; no host/shell/file/web/MCP tools are exposed.
- [TDR-043](../tdrs/TDR-043-assistant-live-model-testing-groq-direct.md) supersedes [TDR-038](../tdrs/TDR-038-assistant-live-model-testing-local-serve.md): live-model tests call the real Groq-backed backend using the configured model and key; they fail rather than skip or fake when the key, model, network, or quota is unavailable, and the model, date, commands, and honest pass/fail evidence are recorded.
- [TDR-034](../tdrs/TDR-034-assistant-local-opencode-serve-runtime.md), [TDR-035](../tdrs/TDR-035-assistant-tools-loopback-bridge.md), [TDR-037](../tdrs/TDR-037-assistant-locked-down-agent-local-serve.md), [TDR-038](../tdrs/TDR-038-assistant-live-model-testing-local-serve.md), and [TDR-039](../tdrs/TDR-039-assistant-local-opencode-model-access.md) are `Superseded`.
- Architecture rules [ARCH-071](../ARCHITECTURE.md#arch-071) to [ARCH-076](../ARCHITECTURE.md#arch-076) supersede [ARCH-046](../ARCHITECTURE.md#arch-046) and [ARCH-065](../ARCHITECTURE.md#arch-065) to [ARCH-070](../ARCHITECTURE.md#arch-070).
- Task plan: [TASK-092](../tasks/TASK-092-assistant-local-opencode-model-access-fix.md) is `Superseded by TASK-093`; new [TASK-093](../tasks/TASK-093-assistant-direct-groq-runtime-swap.md) replaces the OpenCode runtime and configuration with the direct Groq runtime; [TASK-091](../tasks/TASK-091-assistant-live-model-tests-local-serve.md) is re-planned to verify live behavior against direct Groq and is blocked until [TASK-093](../tasks/TASK-093-assistant-direct-groq-runtime-swap.md) is Done and `GROQ_API_KEY` is configured. No live Groq result is claimed yet.
