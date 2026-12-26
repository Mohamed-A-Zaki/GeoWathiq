# Owner answer - AI assistant local OpenCode credential source - 2026-12-26

- **Status:** Recorded (decisions [TDR-039](../tdrs/TDR-039-assistant-local-opencode-model-access.md) approved; credential-source answer later superseded by [ANSWERS-2026-12-26-assistant-groq-direct-openai-compatible.md](ANSWERS-2026-12-26-assistant-groq-direct-openai-compatible.md) and [TDR-040](../tdrs/TDR-040-assistant-groq-direct-openai-compatible-runtime.md))
- **Date:** 2026-12-26
- **Answered by:** Technical owner (project owner in the OpenCode session)
- **Channel:** Written choice in a structured choice prompt in the OpenCode session, after the owner clarified that the intended local runtime was OpenCode (not OpenWhispr)
- **Related:** [FEAT-005](../features/FEAT-005-ai-assistant.md), [TDR-034](../tdrs/TDR-034-assistant-local-opencode-serve-runtime.md), [TDR-036](../tdrs/TDR-036-assistant-model-provider-env-for-local-serve.md), [TDR-037](../tdrs/TDR-037-assistant-locked-down-agent-local-serve.md), [TDR-038](../tdrs/TDR-038-assistant-live-model-testing-local-serve.md), [TDR-039](../tdrs/TDR-039-assistant-local-opencode-model-access.md), [ARCHITECTURE.md](../ARCHITECTURE.md), [TASK-082](../tasks/TASK-082-assistant-e2e-ui-mechanics.md), [TASK-091](../tasks/TASK-091-assistant-live-model-tests-local-serve.md), [TASK-092](../tasks/TASK-092-assistant-local-opencode-model-access-fix.md)
- **Baseline:** v2

> A recommendation is not a decision. The answer below is the technical owner's written choice of credential/model-access path for the supervised local OpenCode server. It changes the approved [TDR-036](../tdrs/TDR-036-assistant-model-provider-env-for-local-serve.md) (option B: backend env `ASSISTANT_API_KEY`), so a new TDR is written and the old one is marked superseded before code changes are planned.

## Reported problem

The assistant returns `ASSISTANT_UNAVAILABLE` / HTTP 503 when the backend runs the live-model path, although the locally installed OpenCode CLI (`opencode`) works on the same machine. The project was mistakenly thought to use OpenWhispr; the owner clarified that the intended runtime is **OpenCode** (the installed CLI/desktop), not OpenWhispr. OpenWhispr was inspected only to resolve the terminology error and is not used by GeoWathiq.

## Diagnosis evidence

- 2026-12-25: `opencode run --standalone -m opencode/deepseek-v4.1-flash-free "Reply with just: ok"` returned `ok` with the local CLI.
- 2026-12-25: the embedded `@opencode/sdk` host with `ASSISTANT_API_KEY` from `backend/.env` returned HTTP 429 `provider.free-limit`; the local OpenCode working path did not share that API-key credential path.
- 2026-12-26: the current supervised local `opencode serve` runtime path was probed through the real backend with the configured `ASSISTANT_API_KEY`; it failed clearly with HTTP 503 `ASSISTANT_UNAVAILABLE` (no skip, no fake reply; temporary users cleaned up).
- 2026-12-26: `opencode run --standalone -m opencode/deepseek-v4.1-flash-free "Reply with just: ok"` returned `ok` (exit 0) even with `OPENCODE_TEST_HOME`, `HOME`, `USERPROFILE`, and `XDG_*` pointing at a new isolated empty directory, `OPENCODE_DISABLE_PROJECT_CONFIG=1`, and no `ASSISTANT_API_KEY` or local OpenCode auth/config. This shows the free model works through OpenCode's built-in default behavior without a backend-injected API key and without the user's global OpenCode config; the backend's injected `providers.opencode.settings.apiKey` from `backend/.env` is the failing difference.

## Questions

1. Should the credential/model-access source for the supervised local OpenCode server switch from the backend env API key ([TDR-036](../tdrs/TDR-036-assistant-model-provider-env-for-local-serve.md) option B) to the local OpenCode runtime's own model-access path with no backend `ASSISTANT_API_KEY` sent?

## Options offered and your choice

### Q1 - Credential/model-access source

**Question (Arabic original, with option labels as shown to the owner):** اللي فهمته من كلامك: المقصود OpenCode (مش OpenWhispr)، وهو منزل عندك كـ package عادي من غير لوجن داخل التطبيق، والموديل المجاني `opencode/deepseek-v4.1-flash-free` كان شغال مع CLI المحلي. دلوقتي السبب في 429 إن الـ backend بيبعت مفتاح ASSISTANT_API_KEY من backend/.env حسب [TDR-036](../tdrs/TDR-036-assistant-model-provider-env-for-local-serve.md) option B، مش بيستخدم مسار OpenCode المحلي اللي شغال. نوافق نغيّر القرار ده (option A) عشان الـ opencode serve يستخدم نفس مسار OpenCode المحلي بدون مفتاح .env? (I understood that you meant OpenCode, installed locally as a normal package without an in-app login, and that the free model `opencode/deepseek-v4.1-flash-free` worked with the local CLI. The 429 is because the backend sends the `ASSISTANT_API_KEY` from `backend/.env` under [TDR-036](../tdrs/TDR-036-assistant-model-provider-env-for-local-serve.md) option B instead of using the working local OpenCode path. Do we agree to change that decision to option A so `opencode serve` uses the same local OpenCode path without the `.env` key?)

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Yes — record the decision and proceed: revisit [TDR-036](../tdrs/TDR-036-assistant-model-provider-env-for-local-serve.md), supersede option B so the supervised `opencode serve` works the same way the local `opencode` CLI does (no env `ASSISTANT_API_KEY` sent), then update [TASK-091](../tasks/TASK-091-assistant-live-model-tests-local-serve.md) and run the live tests | yes | x |
| B | No — keep the env API key path ([TDR-036](../tdrs/TDR-036-assistant-model-provider-env-for-local-serve.md) option B) and wait for a working key/quota | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner on 2026-12-26 in a structured choice prompt in the OpenCode session. The choice supersedes [TDR-036](../tdrs/TDR-036-assistant-model-provider-env-for-local-serve.md) with [TDR-039](../tdrs/TDR-039-assistant-local-opencode-model-access.md).

## Triage

- Not a code defect: the backend correctly followed the approved [TDR-036](../tdrs/TDR-036-assistant-model-provider-env-for-local-serve.md) (env API-key credential path) and [TDR-037](../tdrs/TDR-037-assistant-locked-down-agent-local-serve.md); the failure is the approved credential source not matching the working local OpenCode path.
- Route: new decision [TDR-039](../tdrs/TDR-039-assistant-local-opencode-model-access.md) superseding [TDR-036](../tdrs/TDR-036-assistant-model-provider-env-for-local-serve.md); sync the architecture rules derived from it; then a planned Fix task removes the backend API-key requirement/injection and unblocks [TASK-091](../tasks/TASK-091-assistant-live-model-tests-local-serve.md) for live verification.

## Recorded outcomes

- [TDR-039](../tdrs/TDR-039-assistant-local-opencode-model-access.md): `ASSISTANT_MODEL` remains the only backend model setting (default `opencode/deepseek-v4.1-flash-free`); the backend reads no provider API key, writes no `providers`/API-key block into the generated OpenCode config, and does not send `ASSISTANT_API_KEY` to the child. The supervised `opencode serve` child keeps the backend-owned isolated runtime home and resolves model access through OpenCode's built-in default behavior; no user global config is modified, no model fallback exists, and failures keep the unavailable behavior of [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md).
- [TDR-036](../tdrs/TDR-036-assistant-model-provider-env-for-local-serve.md) is `Superseded by TDR-039`.
- Architecture rule [ARCH-070](../ARCHITECTURE.md#arch-070) supersedes [ARCH-069](../ARCHITECTURE.md#arch-069); [ARCH-068](../ARCHITECTURE.md#arch-068) remains in force (isolated runtime home) and is re-linked to [TDR-039](../tdrs/TDR-039-assistant-local-opencode-model-access.md).
- Task plan: new [TASK-092](../tasks/TASK-092-assistant-local-opencode-model-access-fix.md) removes the backend API-key requirement and injection; [TASK-091](../tasks/TASK-091-assistant-live-model-tests-local-serve.md) is updated for the new credential path and unblocked after [TASK-092](../tasks/TASK-092-assistant-local-opencode-model-access-fix.md); live verification is still required and no passing live result is claimed yet.
