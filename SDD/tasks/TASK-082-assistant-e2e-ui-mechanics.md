# TASK-082: Add Playwright assistant UI mechanics and live-model E2E suites

- **Status:** Ready
- **Date:** 2026-12-24
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Build
- **Depends on:** [TASK-073](TASK-073-assistant-sse-messages-endpoint.md), [TASK-080](TASK-080-assistant-chats-page-and-route.md)
- **Blocked by:** None
- **Sources:** [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-051](../prds/PRD-051-ai-assistant-task-and-question-scope.md), [PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md), [PRD-053](../prds/PRD-053-ai-assistant-per-user-chats-page.md), [PRD-054](../prds/PRD-054-ai-assistant-shared-memory.md), [PRD-055](../prds/PRD-055-ai-assistant-reply-language.md), [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [DS-046](../design-system/README.md#ds-046), [DS-047](../design-system/README.md#ds-047), [DS-048](../design-system/README.md#ds-048), [DS-049](../design-system/README.md#ds-049), [DS-050](../design-system/README.md#ds-050), [DS-051](../design-system/README.md#ds-051), [DS-052](../design-system/README.md#ds-052), [DS-053](../design-system/README.md#ds-053), [DS-054](../design-system/README.md#ds-054), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [TDR-033](../tdrs/TDR-033-assistant-live-model-testing.md), [ARCH-033](../ARCHITECTURE.md#arch-033), [ARCH-062](../ARCHITECTURE.md#arch-062), [ARCH-064](../ARCHITECTURE.md#arch-064)
- **Touches:** e2e/assistant.spec.ts, e2e/assistant-live.spec.ts, e2e/assistant-live.config.ts, e2e/README.md, playwright.config.ts, package.json
- **Thread:** None
- **Issue:** [#190](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/190)

## What

Add the Playwright assistant UI-mechanics suite (`e2e/assistant.spec.ts`) with controlled backend responses in the default e2e run, and the separate live-model Playwright flow suite (`e2e/assistant-live.spec.ts`) with its own config and `test:e2e:assistant:live` script excluded from default e2e, failing rather than skipping when the model is unavailable.

**Out of scope:** Backend live Jest tests ([TASK-081](TASK-081-assistant-live-model-tests.md)); unit/component tests ([TASK-076](TASK-076-assistant-conversation-list-components.md) to [TASK-080](TASK-080-assistant-chats-page-and-route.md)); changing product behavior; running live flows in the default `yarn test:e2e` or CI; production data; adding paid models.

## Why

[TDR-033](../tdrs/TDR-033-assistant-live-model-testing.md) and [ARCH-062](../ARCHITECTURE.md#arch-062) keep Playwright mechanics in `e2e/assistant.spec.ts`; planning Q5 and Q7 added real live-model browser flows and recorded [ARCH-064](../ARCHITECTURE.md#arch-064) requiring `e2e/assistant-live.spec.ts`, a dedicated script, exclusion from default e2e, and fail-not-skip behavior. [DS-046](../design-system/README.md#ds-046) to [DS-054](../design-system/README.md#ds-054) define the UI mechanics covered.

## How

1. Configure Playwright so the default run excludes the live file: add `testIgnore: /assistant-live\.spec\.ts/` to every project in `playwright.config.ts` (and keep the existing responsive ignore patterns working together with arrays where needed); create `e2e/assistant-live.config.ts` (extending or mirroring the base config with `testMatch: /assistant-live\.spec\.ts/`, default Chromium) and add root `package.json` script `"test:e2e:assistant:live": "node --env-file-if-exists=backend/.env --env-file-if-exists=e2e/.env ./node_modules/@playwright/test/cli.js test --config e2e/assistant-live.config.ts"`.
2. Create `e2e/assistant.spec.ts` (deterministic UI mechanics, no real model calls): sign in as System Admin and Viewer using existing e2e helpers; intercept/mock the assistant REST and SSE endpoints with Playwright `page.route` (including chunked `text/event-stream` bodies with `delta`, `proposal`, `result`, `error`, `done`) so the suite runs in the default e2e run. Cover: sidebar entry after Dashboard with label and active state in Arabic and English; `/assistant` new-chat empty state; composer Enter sends / Shift+Enter newline / blank disabled; streaming typing indicator, disabled composer and status, incremental deltas; inline error Alert and manual Retry (no auto-retry); proposal card all six statuses, Confirm executes once on double-click, Cancel sends no confirm, superseded card read-only; conversation list rename/delete dialogs, validation, active highlight, delete clears selection and URL; memory dialog read/empty/clear confirmation and success/failure toasts; invalid/foreign `?chat=` unavailable state; assistant-unavailable state; mobile 375px list Sheet and no horizontal overflow; axe accessibility scan on the assistant page in Arabic and English plus keyboard focus checks (document how mechanics share existing e2e helpers).
3. Create `e2e/assistant-live.spec.ts` (real live-model flows against the real backend/frontend and free model configured via `backend/.env`): do not mock assistant endpoints. Before tests, assert live prerequisites and fail clearly (no `test.skip`) if `ASSISTANT_API_KEY`/model config is missing, or if the first live request shows the model is unavailable/quota/auth failed. Use dedicated non-production test data and unique names/prefixes per run, cleaning up created assets/categories/users/conversations/memory in `afterAll`/`finally` where possible and never touching production-like data. Cover: System Admin asks a data question in Arabic and gets a grounded answer, then in English gets an English reply; asks to create/edit/status-change/soft-delete an asset or create/edit/delete a category → proposal card appears with no data change until Confirm → confirm executes and the conversation shows the actual result (verify data through existing UI or API); Cancel leaves data unchanged; Viewer asks a write → refusal with no data change and Viewer reads work; memory ask-remember then new chat recalls it, memory dialog shows it, clear memory empties it and keeps chats; reload keeps conversation/transcript via `?chat=`; model failure/unavailable simulation only via a dedicated invalid-key or route-intercepted test if needed (not mocking the live model path) and no fabricated reply.
4. Update `e2e/README.md` with the two assistant suites, script names, prerequisites (backend `ASSISTANT_API_KEY`, network, free-model quota, dedicated non-production data), default-run exclusion, and failure-not-skip behavior; add any new env needs to `e2e/.env.example` if introduced.
5. Run `yarn test:e2e:assistant`? Use the existing default command for the mechanics file (`yarn test:e2e -- e2e/assistant.spec.ts` or full default e2e if feasible) and confirm `e2e/assistant-live.spec.ts` is not picked up by default; run the live script if prerequisites are available and record the honest outcome; run root/frontend type checks and lint on changed files; run `sdd_check.py linkify` and `check` after recording the result.

## Acceptance criteria

- **Given** the default Playwright config, **When** the default e2e flow collects tests, **Then** `e2e/assistant.spec.ts` is included and `e2e/assistant-live.spec.ts` is excluded from every project.
- **Given** `yarn test:e2e:assistant:live`, **When** run, **Then** Playwright uses `e2e/assistant-live.config.ts`, runs only `e2e/assistant-live.spec.ts`, and fails (does not skip) with a clear message when the model/credentials/network/quota are unavailable.
- **Given** the deterministic mechanics suite, **When** run with controlled backend responses, **Then** it verifies sidebar placement/access, new-chat send and streaming states, composer keyboard behavior, error/retry with no auto-retry, pending-action card all states and confirm/cancel single-shot behavior, conversation rename/delete dialogs and URL sync, memory dialog view/clear, invalid/foreign chat unavailable state, unavailable model state, mobile Sheet/375px layout without horizontal overflow, and accessibility/keyboard basics in Arabic and English, for both roles where relevant.
- **Given** the live-model Playwright suite with prerequisites met, **When** run, **Then** it verifies real Arabic and English replies, live data answers, write proposal with no data change until confirmation, confirmed execution with actual result, cancel without change, Viewer write refusal, shared memory remember/recall/clear keeping chats, and reload persistence of the conversation, using only dedicated non-production test data that is cleaned up.
- **Given** the live suite runs against a missing/invalid key or exhausted quota, **When** any test starts, **Then** the suite fails clearly with no fake/mocked model response and no skip.
- **Given** `e2e/README.md`, **When** read, **Then** both suites, scripts, prerequisites, exclusions, fail-not-skip rule, and non-production data rule are documented.
- **Given** the mechanics suite run, type checks, lint on changed files, and format check, **When** they run, **Then** they pass; any live suite run result is recorded honestly (with the exact reason if prerequisites were unavailable).

## Blockers

None (runtime prerequisites for executing the live Playwright suite: valid `ASSISTANT_API_KEY`, network, free-model quota, dedicated non-production test data; this is not a planning blocker per planning Q6/Q7)

## Open questions

None

## Planning decisions

**Q5:** Should Playwright cover only UI mechanics with controlled responses, or also real live-model flows?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Playwright covers stable UI mechanics and real live-model end-to-end flows in a separate live suite (Recommended) | ✅ | ✅ |
| B | Playwright covers UI mechanics only; live behavior stays in backend live tests | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner on 2026-12-24 (chat).

**Q7:** Where should the live-model Playwright flows live and how should they run?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Separate `e2e/assistant-live.spec.ts` with dedicated script `test:e2e:assistant:live`, excluded from default e2e; controlled UI mechanics stay in `e2e/assistant.spec.ts` (Recommended) | ✅ | ✅ |
| B | Add live flows to `e2e/assistant.spec.ts` in the default run | | |
| C | Same file gated by an env flag/tag | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner on 2026-12-24 (chat).

## Spec changes

- [ARCHITECTURE.md](../ARCHITECTURE.md#arch-064) added as [ARCH-064](../ARCHITECTURE.md#arch-064): live-model Playwright flows live in `e2e/assistant-live.spec.ts`, run only through the separate `test:e2e:assistant:live` script, are excluded from the default e2e run, and fail rather than skip when the model is unavailable; UI mechanics stay in `e2e/assistant.spec.ts` with controlled backend responses.
