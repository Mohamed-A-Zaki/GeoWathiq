# Owner answer - AI assistant local OpenCode runtime route - 2026-12-25

- **Status:** Recorded (route and follow-up technical choices answered; TDRs written)
- **Date:** 2026-12-25
- **Answered by:** Technical owner (project owner in the OpenCode session)
- **Channel:** Chat report that the locally installed OpenCode (desktop app and npm CLI) works on the machine while the assistant API path reports the model unavailable; written choice answers in structured choice prompts in the OpenCode session after runtime diagnosis
- **Related:** [TDRs](../tdrs/README.md), [TDR-025](../tdrs/TDR-025-assistant-opencode-sdk-embedded-runtime.md), [TDR-026](../tdrs/TDR-026-assistant-model-provider-configuration.md), [TDR-027](../tdrs/TDR-027-assistant-tools-in-process-handlers.md), [TDR-032](../tdrs/TDR-032-assistant-locked-down-agent-configuration.md), [TASK-081](../tasks/TASK-081-assistant-live-model-tests.md), [TASK-084](../tasks/TASK-084-assistant-host-wiring-and-event-delivery-fix.md), [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Baseline:** v2

> A recommendation is not a decision. The answer below is the owner's written choice of route. It changes the approved runtime decision [TDR-025](../tdrs/TDR-025-assistant-opencode-sdk-embedded-runtime.md) (option A: embedded `@opencode/sdk` in-process), so new atomic TDRs are required before any code task is planned. No code was changed for this route.

## Reported problem

The assistant reports the model unavailable through the backend API, although the locally installed OpenCode works for the user (desktop app and `opencode` CLI installed through npm).

## Diagnosis evidence

- Local CLI works on this machine: `opencode run --standalone -m opencode/deepseek-v4.1-flash-free "Reply with just: ok"` returned `ok` (2026-12-25).
- Current `backend/.env` sets `ASSISTANT_MODEL=deepseek-v4.1-flash-free` without the provider prefix. The backend adapter probe returned `session.step.failed` with `provider.quota`, HTTP 402, "balance is empty".
- Correct prefix `opencode/deepseek-v4.1-flash-free` through the adapter returned `session.step.failed` with `provider.free-limit`, HTTP 429 ("Free usage limit reached").
- Even with the `providers` block (including `ASSISTANT_API_KEY`) stripped from the embedded `@opencode/sdk` config, the embedded host still returned `provider.free-limit` HTTP 429. The embedded runtime does not use the working local OpenCode account/session.
- `opencode serve --help` (v2.6.3) offers `--hostname`, `--port`, `--cors`, `--service`, `--stdio`. `@opencode/client` v2.6.7 provides a zero-Effect Promise client over `fetch` matching the embedded SDK's generated API surface.
- The local `opencode auth list` shows only `figma stored`; the working standalone `opencode run` succeeds nevertheless using local session/account behavior that the embedded API-key path does not share.

## Questions

1. Which route should GeoWathiq take to make the assistant use the working local OpenCode?

## Options offered and your choice

### Q1 - Route

Original question and options as presented to the owner (Arabic original; English rendering in parentheses):

**Question:** عايز نمشي بأي مسار عشان نخلي مساعد GeoWathiq يستخدم الأوبن كود اللوكال الشغال عندك؟ (Which route should we take to make the GeoWathiq assistant use the working local OpenCode?)

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | ربط بحساب OpenCode اللوكال (Recommended) (Connect to the local OpenCode account/working runtime) | yes | |
| B | التحويل لـ opencode serve/client (Switch to local `opencode serve` + `@opencode/client`) | | x |
| C | إصلاح صيغة الموديل فقط (Fix the model prefix in `.env` only and retry with the API key) | | |
| D | Not decided yet | | |

**Outcome:** Approved: option B chosen by the technical owner in writing on 2026-12-25 in a structured choice prompt in the OpenCode session. Option B replaces option A of [TDR-025](../tdrs/TDR-025-assistant-opencode-sdk-embedded-runtime.md) (embedded `@opencode/sdk` in-process) with a local `opencode serve` process reached through `@opencode/client`.

## Triage

- Not a code defect: the backend correctly follows [TDR-025](../tdrs/TDR-025-assistant-opencode-sdk-embedded-runtime.md) and [TDR-026](../tdrs/TDR-026-assistant-model-provider-configuration.md). The failure is the approved runtime choice not sharing the working local OpenCode account, plus a misconfigured `ASSISTANT_MODEL` value in `backend/.env` (operational configuration, to be corrected when the new runtime task is implemented).
- Route: new TDR(s) superseding [TDR-025](../tdrs/TDR-025-assistant-opencode-sdk-embedded-runtime.md); affected decisions [TDR-026](../tdrs/TDR-026-assistant-model-provider-configuration.md), [TDR-027](../tdrs/TDR-027-assistant-tools-in-process-handlers.md), [TDR-032](../tdrs/TDR-032-assistant-locked-down-agent-configuration.md), and architecture rules ([ARCH-047](../ARCHITECTURE.md#arch-047) and related) must be reconciled after the new decisions are approved. Then a planned task replaces the adapter, tool bridge, and lifecycle and proves a real assistant reply end to end.

## Follow-up questions for the new TDRs

All questions below were asked and answered in writing on 2026-12-25 in structured choice prompts in the OpenCode session (technical owner). Original Arabic labels are recorded verbatim with English renderings; option order matches what was offered.

### Q2 - Server ownership and lifecycle

**Question:** مين يملك/يشغّل عملية `opencode serve` اللي الباك إند هيتصل بيها؟ (Who owns and runs the `opencode serve` process the backend connects to?)

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | الباك إند يشغّلها (spawns and supervises `opencode serve` as a child process on loopback with a dynamic port, restarts on crash, stops with the backend) | yes | x |
| B | سيرفر قائم تشغّله إنت (connect to an already-running `opencode serve` service started by the user, URL/port from env) | | |
| C | الاتنين (child process + عنوان جاهز) (spawn by default and also accept a pre-existing server URL in env) | | |
| D | Not decided yet | | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-25.

### Q3 - Tool bridge

**Question:** إزاي أدوات GeoWathiq (قراءة/اقتراح كتابة) توصل للـ agent اللي شغال جوّه `opencode serve`؟ (How do the GeoWathiq read/write-proposal tools reach the agent running inside `opencode serve`?)

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Plugin محلي + HTTP loopback للباك إند (local OpenCode plugin loaded into `opencode serve` calls a backend-internal loopback HTTP endpoint with a short-lived per-turn token; tool handlers remain in-process NestJS handlers with the existing permissions and pending actions) | yes | x |
| B | MCP server من الباك إند (the backend hosts an MCP server with the same tools and `opencode serve` connects as an MCP client) | | |
| C | إعادة كتابة الأدوات plugin جوّه السيرفر (re-implement tools as an in-server plugin without calling back to the backend) | | |
| D | Not decided yet | | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-25.

### Q4 - Model and credential source for the local server

**Question:** منين `opencode serve` هياخد الموديل والمصادقة؟ (Where does `opencode serve` take the model and authentication from?)

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | حساب/إعداد OpenCode اللوكال (use the local OpenCode account/config as-is, with `ASSISTANT_MODEL` still selecting the model and no `ASSISTANT_API_KEY` sent to the server) | yes | |
| B | نفس env الحالي (API key) (keep sending the model and API key from `backend/.env` as in [TDR-026](../tdrs/TDR-026-assistant-model-provider-configuration.md)) | | x |
| C | هيبريد: لوكال افتراضي مع env override (local account by default with an env override for key/provider) | | |
| D | Not decided yet | | |

**Outcome:** Option B chosen by the technical owner in writing on 2026-12-25. The recommended option was A; the owner chose B with the known diagnosis that the embedded SDK with the same API key returned HTTP 429 `provider.free-limit`. The sustainment of the env-based credential path is an explicit owner choice and becomes a live-verification risk recorded in [TDR-036](../tdrs/TDR-036-assistant-model-provider-env-for-local-serve.md).

### Q5 - Replacement of the embedded runtime

**Question:** بعد التحويل لـ `opencode serve` + `@opencode/client`، نعمل إيه في مسار الـ embedded `@opencode/sdk` الحالي؟ (After switching to `opencode serve` + `@opencode/client`, what happens to the current embedded `@opencode/sdk` path?)

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | استبداله بالكامل (remove the embedded `@opencode/sdk` path completely; one runtime path behind the existing adapter interface and fake adapters for tests) | yes | x |
| B | الإبقاء عليه كـ fallback (keep both runtimes behind an env switch, local server default, embedded fallback) | | |
| C | Not decided yet | | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-25.

### Q6 - Confirmation of the TDR package

**Question:** نأكد ونكتب الـ 5 TDRs الجديدة ([TDR-034](../tdrs/TDR-034-assistant-local-opencode-serve-runtime.md) لـ [TDR-038](../tdrs/TDR-038-assistant-live-model-testing-local-serve.md)) وتحديث فهرس الـ TDRs وسجل الإجابات؟ (Confirm and write the five new TDRs [TDR-034](../tdrs/TDR-034-assistant-local-opencode-serve-runtime.md) to [TDR-038](../tdrs/TDR-038-assistant-live-model-testing-local-serve.md) and update the TDR index and answers record?)

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | أكد واكتب الـ TDRs (confirm and write the five TDRs, supersede [TDR-025](../tdrs/TDR-025-assistant-opencode-sdk-embedded-runtime.md), [TDR-026](../tdrs/TDR-026-assistant-model-provider-configuration.md), [TDR-027](../tdrs/TDR-027-assistant-tools-in-process-handlers.md), [TDR-032](../tdrs/TDR-032-assistant-locked-down-agent-configuration.md), [TDR-033](../tdrs/TDR-033-assistant-live-model-testing.md), update the index, and run linkify/check) | yes | x |
| B | غيّر حاجة قبل الكتابة (change something before writing) | | |
| C | Not decided yet | | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-25.

## Recorded outcomes

- [TDR-034](../tdrs/TDR-034-assistant-local-opencode-serve-runtime.md): replace the embedded `@opencode/sdk` in-process runtime with a backend-supervised local `opencode serve` reached through `@opencode/client`. Supersedes [TDR-025](../tdrs/TDR-025-assistant-opencode-sdk-embedded-runtime.md).
- [TDR-035](../tdrs/TDR-035-assistant-tools-loopback-bridge.md): GeoWathiq tools stay in-process NestJS handlers, invoked from `opencode serve` through a local OpenCode plugin and a backend-internal loopback HTTP endpoint authenticated by a short-lived per-turn token. Supersedes [TDR-027](../tdrs/TDR-027-assistant-tools-in-process-handlers.md).
- [TDR-036](../tdrs/TDR-036-assistant-model-provider-env-for-local-serve.md): `opencode serve` receives the model and API key from `backend/.env` (`ASSISTANT_MODEL`, `ASSISTANT_API_KEY`) as in [TDR-026](../tdrs/TDR-026-assistant-model-provider-configuration.md), not the local OpenCode account. Supersedes [TDR-026](../tdrs/TDR-026-assistant-model-provider-configuration.md).
- [TDR-037](../tdrs/TDR-037-assistant-locked-down-agent-local-serve.md): the locked-down `assistant` agent, tool allowlist, no workspace access, system instructions, and server-side enforcement are applied to the supervised local server. Supersedes [TDR-032](../tdrs/TDR-032-assistant-locked-down-agent-configuration.md).
- [TDR-038](../tdrs/TDR-038-assistant-live-model-testing-local-serve.md): live-model behavior tests keep the [TDR-033](../tdrs/TDR-033-assistant-live-model-testing.md) strategy and run against the supervised local server. Supersedes [TDR-033](../tdrs/TDR-033-assistant-live-model-testing.md).
- No other decisions were changed: [TDR-028](../tdrs/TDR-028-assistant-server-side-pending-action-confirmation.md), [TDR-029](../tdrs/TDR-029-assistant-postgres-source-of-truth.md), [TDR-030](../tdrs/TDR-030-assistant-shared-memory-summary.md), and [TDR-031](../tdrs/TDR-031-assistant-sse-streaming-api.md) remain as approved.
- Downstream sync (architecture rules such as `ARCH-047`, task references, and env correction) is tracked as the next step and is not changed by this answer record.

## Architecture sync questions (2026-12-25)

Asked in a structured choice prompt in the OpenCode session (technical owner) to sync [ARCHITECTURE.md](../ARCHITECTURE.md) with the new runtime TDRs.

### Q7 - Bridge endpoint placement

**Question:** فين يشتغل الـ HTTP loopback endpoint بتاع جسر الأدوات (اللي الـ plugin بيستدعيه)؟ (Where does the loopback HTTP endpoint invoked by the bridge plugin run?)

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Dedicated internal HTTP listener on `127.0.0.1` with a dynamic port, owned by the assistant module lifecycle, not under the public API/OpenAPI | yes | x |
| B | Internal controller route on the existing NestJS API server restricted to loopback clients plus token | | |
| C | Not decided yet | | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-25. Recorded as [ARCH-066](../ARCHITECTURE.md#arch-066).

### Q8 - Bridge plugin file location

**Question:** فين يعيش ملف الـ plugin المحلي اللي `opencode serve` بيحمّله لنداء الجسر؟ (Where does the local OpenCode plugin loaded by `opencode serve` live?)

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Standalone file under `backend/src/modules/assistant/opencode/plugin/` included in the backend build output, passed to the server by absolute path through backend configuration | yes | x |
| B | Separate package/folder `backend/opencode-plugin/` with its own build | | |
| C | Generated at runtime by the backend into its config directory | | |
| D | Not decided yet | | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-25. Recorded as [ARCH-066](../ARCHITECTURE.md#arch-066).

### Q9 - Bridge listener and token code location

**Question:** فين يعيش كود الـ loopback bridge (الـ listener/dispatcher وخدمة توكن الدور) جوّه موديول الـ assistant؟ (Where does the loopback bridge listener/dispatcher and per-turn token service code live?)

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | `backend/src/modules/assistant/opencode/bridge/` | yes | x |
| B | `backend/src/modules/assistant/tools/bridge/` | | |
| C | `backend/src/modules/assistant/services/` | | |
| D | Not decided yet | | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-25. Recorded as [ARCH-066](../ARCHITECTURE.md#arch-066) and [ARCH-067](../ARCHITECTURE.md#arch-067).

### Q10 - Architecture update confirmation

**Question:** نأكد ونكتب تحديث `SDD/ARCHITECTURE.md` ([ARCH-065](../ARCHITECTURE.md#arch-065) to [ARCH-069](../ARCHITECTURE.md#arch-069), [ARCH-047](../ARCHITECTURE.md#arch-047) superseded, sections and tables synced)? (Confirm writing the proposed architecture update?)

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Confirm and write the update: new [ARCH-065](../ARCHITECTURE.md#arch-065) to [ARCH-069](../ARCHITECTURE.md#arch-069), [ARCH-047](../ARCHITECTURE.md#arch-047) superseded by [ARCH-065](../ARCHITECTURE.md#arch-065), sync sections/tables/approval record, run linkify and check | yes | x |
| B | Change something before writing | | |
| C | Not decided yet | | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-25. Written into [ARCHITECTURE.md](../ARCHITECTURE.md): [ARCH-065](../ARCHITECTURE.md#arch-065) supersedes `ARCH-047`, with new rules [ARCH-066](../ARCHITECTURE.md#arch-066) to [ARCH-069](../ARCHITECTURE.md#arch-069).
