# TASK-082: Add Playwright assistant UI mechanics and live-model E2E suites

- **Status:** Done
- **Date:** 2026-12-24
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Build
- **Depends on:** [TASK-073](TASK-073-assistant-sse-messages-endpoint.md), [TASK-080](TASK-080-assistant-chats-page-and-route.md)
- **Blocked by:** None
- **Sources:** [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-051](../prds/PRD-051-ai-assistant-task-and-question-scope.md), [PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md), [PRD-053](../prds/PRD-053-ai-assistant-per-user-chats-page.md), [PRD-054](../prds/PRD-054-ai-assistant-shared-memory.md), [PRD-055](../prds/PRD-055-ai-assistant-reply-language.md), [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [DS-046](../design-system/README.md#ds-046), [DS-047](../design-system/README.md#ds-047), [DS-048](../design-system/README.md#ds-048), [DS-049](../design-system/README.md#ds-049), [DS-050](../design-system/README.md#ds-050), [DS-051](../design-system/README.md#ds-051), [DS-052](../design-system/README.md#ds-052), [DS-053](../design-system/README.md#ds-053), [DS-054](../design-system/README.md#ds-054), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [TDR-040](../tdrs/TDR-040-assistant-groq-direct-openai-compatible-runtime.md), [TDR-041](../tdrs/TDR-041-assistant-in-process-function-calling-tools.md), [TDR-042](../tdrs/TDR-042-assistant-backend-owned-locked-down-agent-groq.md), [TDR-043](../tdrs/TDR-043-assistant-live-model-testing-groq-direct.md), [ARCH-033](../ARCHITECTURE.md#arch-033), [ARCH-064](../ARCHITECTURE.md#arch-064), [ARCH-071](../ARCHITECTURE.md#arch-071), [ARCH-073](../ARCHITECTURE.md#arch-073), [ARCH-075](../ARCHITECTURE.md#arch-075), [answer](../open-questions/ANSWERS-2026-12-26-assistant-groq-direct-openai-compatible.md)
- **Touches:** e2e/assistant.spec.ts, e2e/assistant-live.spec.ts, e2e/assistant-live.config.ts, e2e/README.md, playwright.config.ts, package.json
- **Thread:** None
- **Issue:** [#190](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/190)

## What

Add the Playwright assistant UI-mechanics suite (`e2e/assistant.spec.ts`) with controlled backend responses in the default e2e run, and the separate live-model Playwright flow suite (`e2e/assistant-live.spec.ts`) with its own config and `test:e2e:assistant:live` script excluded from default e2e, failing rather than skipping when the model is unavailable.

**Out of scope:** Live-model verification and updates to the live-model Playwright flows and backend live Jest tests ([TASK-091](TASK-091-assistant-live-model-tests-local-serve.md)); unit/component tests ([TASK-076](TASK-076-assistant-conversation-list-components.md) to [TASK-080](TASK-080-assistant-chats-page-and-route.md)); changing product behavior; running live flows in the default `yarn test:e2e` or CI; production data; adding paid models.

## Why

[TDR-043](../tdrs/TDR-043-assistant-live-model-testing-groq-direct.md) and [ARCH-064](../ARCHITECTURE.md#arch-064) keep Playwright mechanics in `e2e/assistant.spec.ts` with controlled backend responses and require the separate live-model browser flows in `e2e/assistant-live.spec.ts`, a dedicated script, exclusion from default e2e, and fail-not-skip behavior; live-model verification and any updates to those live flows are owned by [TASK-091](TASK-091-assistant-live-model-tests-local-serve.md) against the direct Groq Cloud runtime of [TDR-040](../tdrs/TDR-040-assistant-groq-direct-openai-compatible-runtime.md) to [TDR-042](../tdrs/TDR-042-assistant-backend-owned-locked-down-agent-groq.md) (superseding the earlier local OpenCode runtime decisions). [DS-046](../design-system/README.md#ds-046) to [DS-054](../design-system/README.md#ds-054) define the UI mechanics covered.

## How

1. Configure Playwright so the default run excludes the live file: add `testIgnore: /assistant-live\.spec\.ts/` to every project in `playwright.config.ts` (and keep the existing responsive ignore patterns working together with arrays where needed); create `e2e/assistant-live.config.ts` (extending or mirroring the base config with `testMatch: /assistant-live\.spec\.ts/`, default Chromium) and add root `package.json` script `"test:e2e:assistant:live": "node --env-file-if-exists=backend/.env --env-file-if-exists=e2e/.env ./node_modules/@playwright/test/cli.js test --config e2e/assistant-live.config.ts"`.
2. Create `e2e/assistant.spec.ts` (deterministic UI mechanics, no real model calls): sign in as System Admin and Viewer using existing e2e helpers; intercept/mock the assistant REST and SSE endpoints with Playwright `page.route` (including chunked `text/event-stream` bodies with `delta`, `proposal`, `result`, `error`, `done`) so the suite runs in the default e2e run. Cover: sidebar entry after Dashboard with label and active state in Arabic and English; `/assistant` new-chat empty state; composer Enter sends / Shift+Enter newline / blank disabled; streaming typing indicator, disabled composer and status, incremental deltas; inline error Alert and manual Retry (no auto-retry); proposal card all six statuses, Confirm executes once on double-click, Cancel sends no confirm, superseded card read-only; conversation list rename/delete dialogs, validation, active highlight, delete clears selection and URL; memory dialog read/empty/clear confirmation and success/failure toasts; invalid/foreign `?chat=` unavailable state; assistant-unavailable state; mobile 375px list Sheet and no horizontal overflow; axe accessibility scan on the assistant page in Arabic and English plus keyboard focus checks (document how mechanics share existing e2e helpers).
3. Create `e2e/assistant-live.spec.ts` (real live-model flows against the real backend/frontend and the Groq model configured via `GROQ_API_KEY`/`ASSISTANT_MODEL` in `backend/.env`; see [TDR-040](../tdrs/TDR-040-assistant-groq-direct-openai-compatible-runtime.md)): do not mock assistant endpoints. Before tests, assert live prerequisites and fail clearly (no `test.skip`) if `GROQ_API_KEY`/model config is missing or blank, or if the first live request shows the model is unavailable/unauthorized/quota-limited/network-failed. Use dedicated non-production test data and unique names/prefixes per run, cleaning up created assets/categories/users/conversations/memory in `afterAll`/`finally` where possible and never touching production-like data. Cover: System Admin asks a data question in Arabic and gets a grounded answer, then in English gets an English reply; asks to create/edit/status-change/soft-delete an asset or create/edit/delete a category → proposal card appears with no data change until Confirm → confirm executes and the conversation shows the actual result (verify data through existing UI or API); Cancel leaves data unchanged; Viewer asks a write → refusal with no data change and Viewer reads work; memory ask-remember then new chat recalls it, memory dialog shows it, clear memory empties it and keeps chats; reload keeps conversation/transcript via `?chat=`; model failure/unavailable simulation only via a dedicated invalid-key or route-intercepted test if needed (not mocking the live model path) and no fabricated reply.
4. Update `e2e/README.md` with the two assistant suites, script names, prerequisites (`GROQ_API_KEY`, `ASSISTANT_MODEL` default `openai/gpt-oss-120b`, network, Groq free-tier quota, dedicated non-production data), default-run exclusion, and failure-not-skip behavior; add any new env needs to `e2e/.env.example` if introduced.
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

None (runtime prerequisites for executing the live Playwright suite: configured `GROQ_API_KEY` supplied by the owner in `backend/.env`, `ASSISTANT_MODEL` default `openai/gpt-oss-120b`, network access, available Groq model/free-tier quota, dedicated non-production test data, and [TASK-093](TASK-093-assistant-direct-groq-runtime-swap.md) Done per [TDR-040](../tdrs/TDR-040-assistant-groq-direct-openai-compatible-runtime.md)/[TDR-043](../tdrs/TDR-043-assistant-live-model-testing-groq-direct.md); old `ASSISTANT_API_KEY`/OpenCode runtime entries are ignored; this is not a planning blocker per planning Q6/Q7)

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

- 2026-12-26 direct-Groq re-plan: the technical owner's written choice answers in [the answer record](../open-questions/ANSWERS-2026-12-26-assistant-groq-direct-openai-compatible.md) approved [TDR-040](../tdrs/TDR-040-assistant-groq-direct-openai-compatible-runtime.md) to [TDR-043](../tdrs/TDR-043-assistant-live-model-testing-groq-direct.md), superseding [TDR-034](../tdrs/TDR-034-assistant-local-opencode-serve-runtime.md), [TDR-035](../tdrs/TDR-035-assistant-tools-loopback-bridge.md), [TDR-037](../tdrs/TDR-037-assistant-locked-down-agent-local-serve.md), [TDR-038](../tdrs/TDR-038-assistant-live-model-testing-local-serve.md), and [TDR-039](../tdrs/TDR-039-assistant-local-opencode-model-access.md); [ARCH-071](../ARCHITECTURE.md#arch-071) to [ARCH-076](../ARCHITECTURE.md#arch-076) supersede [ARCH-046](../ARCHITECTURE.md#arch-046) and [ARCH-065](../ARCHITECTURE.md#arch-065) to [ARCH-070](../ARCHITECTURE.md#arch-070). This task's Sources and runtime prerequisites were updated to the direct Groq runtime (`GROQ_API_KEY`, `ASSISTANT_MODEL` default `openai/gpt-oss-120b`; see [TDR-040](../tdrs/TDR-040-assistant-groq-direct-openai-compatible-runtime.md)); live verification and updates to `e2e/assistant-live.spec.ts`, the backend live suite, and docs remain owned by [TASK-091](TASK-091-assistant-live-model-tests-local-serve.md), now depending on [TASK-093](TASK-093-assistant-direct-groq-runtime-swap.md) and blocked by `GROQ_API_KEY`. Earlier implementation record entries and their local-OpenCode environment notes remain as history.
- 2026-12-26 earlier re-plan after [TDR-039](../tdrs/TDR-039-assistant-local-opencode-model-access.md) (superseding [TDR-036](../tdrs/TDR-036-assistant-model-provider-env-for-local-serve.md)) and [ARCH-070](../ARCHITECTURE.md#arch-070) (superseding [ARCH-069](../ARCHITECTURE.md#arch-069)), per the owner's written answer in [the earlier answer record](../open-questions/ANSWERS-2026-12-26-assistant-local-opencode-credential-source.md): Sources and runtime prerequisites were updated to drop `ASSISTANT_API_KEY`; the `e2e/assistant-live.spec.ts` prerequisite/documentation updates and live verification remained owned by [TASK-091](TASK-091-assistant-live-model-tests-local-serve.md); this plan was later superseded by the direct-Groq re-plan above.
- 2026-12-25/2026-12-26 earlier implementation records remain unchanged as history.
- [ARCHITECTURE.md](../ARCHITECTURE.md#arch-064) added as [ARCH-064](../ARCHITECTURE.md#arch-064): live-model Playwright flows live in `e2e/assistant-live.spec.ts`, run only through the separate `test:e2e:assistant:live` script, are excluded from the default e2e run, and fail rather than skip when the model is unavailable; UI mechanics stay in `e2e/assistant.spec.ts` with controlled backend responses.

## Implementation record

- **Started:** 2026-12-25
- **Finished:** 2026-12-27
- **Result:** Done (deterministic mechanics suite 19/19 passing; live-model Playwright flows verified 7/7 cumulative under [TASK-091](TASK-091-assistant-live-model-tests-local-serve.md) against the real Groq Cloud model `openai/gpt-oss-120b` with cleanup, leak audit, and teardown passing; one test-only Close locator fix in the shared-memory live case)

### Files
| Path | Change | Purpose |
|---|---|---|
| `e2e/assistant.spec.ts` | Created; modified 2026-12-26 | Deterministic UI mechanics suite with a stateful `page.route` mock of assistant REST/SSE, covering sidebar placement/active state (Arabic/English), new-chat empty state, composer blank/Shift+Enter/Enter behavior, typing/status/disabled/incremental deltas, inline error + manual Retry with no auto-retry, all six proposal statuses, single Confirm, Cancel without confirm, superseded/non-pending read-only cards, conversation rename/delete dialogs/validation/URL sync, memory dialog read/empty/clear success/failure, invalid/foreign `?chat=` unavailable state, assistant-unavailable thread state, 375 px mobile list Sheet with no horizontal overflow, keyboard/focus checks, and axe scans in Arabic and English (How steps 2, 4; AC 3, 6). The resumed 2026-12-26 run replaced the immediate sidebar background comparison with `expect.poll` to wait for the link's CSS colour transition. |
| `e2e/assistant-live.spec.ts` | Created; modified 2026-12-26 and 2026-12-27 | Live-model browser suite against the real stack and free model with dedicated temporary users, unique `runToken` data, and `afterAll` cleanup; covers grounded Arabic answer + Arabic reply and English follow-up/reply, reload persistence via `?chat=`, asset create/edit/status-change/soft-delete and category create/edit/delete proposals with no change before Confirm and actual results after, Cancel leaving data unchanged, Viewer write refusal and reads, memory remember/recall/dialog/clear keeping chats, and one dedicated route-intercepted unavailable/retry failure with no fabricated reply; fails clearly with no `test.skip` when prerequisites are missing (How steps 3, 6; AC 2, 4, 5) |
| `e2e/assistant-live.config.ts` | Created | Dedicated Chromium-only config running only `assistant-live.spec.ts` (8 tests) with root-correct paths/webServer; used only by `test:e2e:assistant:live` (How steps 1, 3; AC 2) |
| `playwright.config.ts` | Modified | Excludes `assistant-live.spec.ts` from every desktop and mobile project while preserving the responsive-only mobile project and exclusion patterns; default list shows assistant mechanics and no live spec (How step 1; AC 1) |
| `package.json` | Modified | Added root script `test:e2e:assistant:live` with the required `--config e2e/assistant-live.config.ts` invocation and env loading (How steps 1, 3; AC 2) |
| `e2e/README.md` | Modified | Documented both assistant suites, scripts, live prerequisites (`ASSISTANT_API_KEY`/`ASSISTANT_MODEL`, network, free-model quota, seeded local stack, dedicated non-production data), default-run exclusion, fail-not-skip rule, and shared support reuse (How step 4; AC 6); spec link updated from superseded [TDR-033](../tdrs/TDR-033-assistant-live-model-testing.md) to [TDR-038](../tdrs/TDR-038-assistant-live-model-testing-local-serve.md) on 2026-12-26 |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Default Playwright collection includes `e2e/assistant.spec.ts` and excludes `e2e/assistant-live.spec.ts` from every project | `yarn test:e2e --list` (2026-12-25); `node node_modules/@playwright/test/cli.js test --list` (2026-12-26) | Pass: 36 tests in 10 files; all 19 `assistant.spec.ts` tests listed on `chromium`; `assistant-live.spec.ts` absent |
| 2 | `yarn test:e2e:assistant:live` uses `e2e/assistant-live.config.ts`, runs only `assistant-live.spec.ts`, and fails clearly when prerequisites are unavailable | `yarn test:e2e:assistant:live --list`; `yarn test:e2e:assistant:live` (2026-12-25); Node Playwright CLI list and live probe (2026-12-26) | Pass for config/selection/failure behavior: lists 8 tests in 1 file; 2026-12-25 missing-key run failed at `beforeAll` with `Live assistant suite prerequisite missing: ASSISTANT_API_KEY is not set...` (1 failed, 7 did not run) and no skip; 2026-12-26 configured-key probe reached the real backend/model path and failed clearly with HTTP 503 `ASSISTANT_UNAVAILABLE` (1 failed, no skip) |
| 3 | Mechanics suite verifies controlled backend UI mechanics, keyboard/composer/streaming/error/proposal/dialog/URL/availability/mobile/a11y coverage in Arabic and English for relevant roles | `yarn test:e2e -- e2e/assistant.spec.ts` (2026-12-25); `node --env-file-if-exists=backend/.env --env-file-if-exists=e2e/.env node_modules/@playwright/test/cli.js test e2e/assistant.spec.ts` (2026-12-26) | Pass: 19/19 tests passed in 1.8m on 2026-12-25; resumed run first reproduced 18/19 because the Arabic sidebar active-background assertion raced the CSS colour transition, then passed 19/19 in 2.4m after replacing the immediate comparison with `expect.poll` |
| 4 | Live suite verifies real Arabic/English replies, grounded data answers, proposal Confirm/Cancel behavior, Viewer refusal/reads, memory remember/recall/clear keeping chats, reload persistence, and non-production cleanup | Live-model Playwright suite against the real stack under [TASK-091](TASK-091-assistant-live-model-tests-local-serve.md) (2026-12-26 and 2026-12-27) | Pass: live Chromium coverage is 7/7 cumulative (grounded Arabic answer with English follow-up/reload, asset create/edit, asset status-change/soft-delete, category create/edit/delete, Cancel, Viewer refusal/reads, shared memory remember/recall/dialog/clear keeping chats), all against real frontend, backend, PostgreSQL, and Groq Cloud `openai/gpt-oss-120b`; no fake/mocked model response or skip. Disposable-database cleanup left 10,000 active assets, 10 categories, 0 conversations/memory/pending actions, and 0 active temporary users; key leak scans returned 0 hits. The shared-memory case required a test-only Close locator fix (`.first()`) before its 1/1 rerun. |
| 5 | Live suite fails clearly with no mocked model response and no skip for missing key/quota/network/model failure | `yarn test:e2e:assistant:live` with missing `ASSISTANT_API_KEY` (2026-12-25); live probe with configured key (2026-12-26) | Pass: clear prerequisite error before any model call on missing key; configured-key run failed clearly with HTTP 503 `ASSISTANT_UNAVAILABLE`; 1 failed, 7 did not run for the probe, no skip, no mocked model response |
| 6 | `e2e/README.md` documents both suites, scripts, prerequisites, exclusions, fail-not-skip, and non-production data rules | Review of `e2e/README.md`; spec links updated to [TDR-038](../tdrs/TDR-038-assistant-live-model-testing-local-serve.md) on 2026-12-26 | Pass |
| 7 | Mechanics suite, type checks, lint on changed files, and format check pass | `yarn --cwd frontend typecheck`; temporary root tsconfig + `frontend tsc -p .tmp-e2e-tsconfig.json`; `backend/node_modules/.bin/prettier.cmd --config backend/.prettierrc --check` on changed files (2026-12-25); rerun 2026-12-26 with Node CLI and `--end-of-line auto` for CRLF working copies | Pass: frontend typecheck passed; e2e/config files type-checked with 0 errors (temp config removed); Prettier check passed on `e2e/assistant.spec.ts`, `e2e/assistant-live.spec.ts`, `e2e/assistant-live.config.ts`, `playwright.config.ts`, `package.json`, and `e2e/README.md`. No root/e2e ESLint configuration exists, so lint on changed e2e files is not applicable |

Commands run:
- `yarn test:e2e -- e2e/assistant.spec.ts` — 2026-12-25 final run 19 passed (1.8m); intermediate runs exposed selector/mock-cache issues that were fixed in the spec.
- `yarn test:e2e --list` — 36 tests in 10 files, mechanics suite included, live suite excluded.
- `yarn test:e2e:assistant:live --list` — 8 tests in 1 file.
- `yarn test:e2e:assistant:live` — 2026-12-25 failed at `beforeAll` with the clear missing `ASSISTANT_API_KEY` prerequisite message; 7 tests did not run; no skips.
- `yarn --cwd frontend typecheck` — passed.
- Temporary `.tmp-e2e-tsconfig.json` + `frontend/node_modules/.bin/tsc.cmd -p .tmp-e2e-tsconfig.json` — passed with 0 errors; temporary config removed.
- `backend/node_modules/.bin/prettier.cmd --config backend/.prettierrc --check ...` — passed for all changed files.
- Resumed 2026-12-26: `node node_modules/@playwright/test/cli.js test --list` — 36 tests in 10 files; 19 `assistant.spec.ts` tests listed; `assistant-live.spec.ts` absent.
- Resumed 2026-12-26: `node --env-file-if-exists=backend/.env --env-file-if-exists=e2e/.env node_modules/@playwright/test/cli.js test --config e2e/assistant-live.config.ts --list` — 8 tests in 1 file.
- Resumed 2026-12-26: `node --env-file-if-exists=backend/.env --env-file-if-exists=e2e/.env node_modules/@playwright/test/cli.js test e2e/assistant.spec.ts` — first run 18/19 (Arabic sidebar active-background assertion raced the colour transition); after the `expect.poll` fix, 19/19 passed in 2.4m.
- Resumed 2026-12-26: `node --env-file-if-exists=backend/.env --env-file-if-exists=e2e/.env node_modules/@playwright/test/cli.js test --config e2e/assistant-live.config.ts --grep "grounded data question"` — 1 failed in 15.5s with HTTP 503 `ASSISTANT_UNAVAILABLE`; no skip; temporary users cleaned up as inactive.
- Resumed 2026-12-26: `node frontend/node_modules/typescript/bin/tsc -b frontend/tsconfig.json --noEmit` — passed (exit 0); temporary root `.tmp-e2e-tsconfig.json` + `node frontend/node_modules/typescript/bin/tsc -p .tmp-e2e-tsconfig.json` — passed with 0 errors (temp config removed).
- Resumed 2026-12-26: `node backend/node_modules/prettier/bin/prettier.cjs --config backend/.prettierrc --end-of-line auto --check e2e/assistant.spec.ts e2e/assistant-live.spec.ts e2e/assistant-live.config.ts e2e/README.md playwright.config.ts package.json` — passed.

### Deviations
- Dependency gate exception: `TASK-073` was `In progress` when this task was claimed (approved by the user in writing on 2026-12-25); it is `Done` now.
- No new environment variables were introduced (`ASSISTANT_API_KEY` and `ASSISTANT_MODEL` are backend `.env` variables already loaded by the script), so `e2e/.env.example` was left unchanged and the live prerequisites are documented in `e2e/README.md`.
- Local environment: the demo users `admin.01` and `viewer.01` in the local non-production database had password hashes that did not match the untracked `e2e/.env`; both were updated to the local `e2e/.env` passwords so the mechanics suite could authenticate. No repository file or production data was changed.
- Resumed 2026-12-26: fixed the mechanics sidebar active-state check to wait for the CSS background transition with `expect.poll` instead of reading `getComputedStyle` immediately; this is a test-timing fix inside the task's Touches.
- Resumed 2026-12-26: updated the superseded [TDR-033](../tdrs/TDR-033-assistant-live-model-testing.md) spec references in `e2e/README.md`, `e2e/assistant-live.config.ts`, and `e2e/assistant-live.spec.ts` to the approved [TDR-038](../tdrs/TDR-038-assistant-live-model-testing-local-serve.md) used by this task's Sources.
- Resumed 2026-12-26: the live-model verification remains outside this task's completed checks and is owned by [TASK-091](TASK-091-assistant-live-model-tests-local-serve.md); the live probe was run only to record the current honest failure state, not to claim a passing live run.

### Follow-ups
- Run `yarn test:e2e:assistant:live` end to end under [TASK-091](TASK-091-assistant-live-model-tests-local-serve.md) once a working model/key/quota is available; record the real pass/fail result, model/runtime version, and cleanup evidence there.
- Observation for triage: a failed assistant turn currently renders both the persisted error event alert and the live inline error alert (two `[data-slot="assistant-error-alert"]` nodes, only one with Retry). The mechanics spec scopes to the Retry-bearing alert; if duplicate alerts are unintended, route it through triage rather than changing behavior here.

### Direct Groq verification update (2026-12-26)

The live Chromium Arabic data question, English follow-up and reload case passed with the real Groq model. Six browser cases remain unverified. The backend live run reached HTTP 429 in three cases. See [TASK-091](TASK-091-assistant-live-model-tests-local-serve.md). No change to the mechanics suite.

### Paced verification (2026-12-26)

The new [TASK-091](TASK-091-assistant-live-model-tests-local-serve.md) backend run reached Groq without HTTP 429. The forget check failed and a Viewer reply used the wrong language. The live browser suite was not restarted after that failure. The prior Chromium result and six outstanding browser cases remain unchanged.

### Direct-Groq full live-flow verification update (2026-12-26)

The [TASK-091](TASK-091-assistant-live-model-tests-local-serve.md) backend live suite passed 4/4 tests (`openai/gpt-oss-120b`), live-confirming the [TASK-094](TASK-094-assistant-forget-matching.md) forget fix and [TASK-095](TASK-095-assistant-latest-message-language.md) reply-language fix. The paced Chromium live suite passed 2 of 7 cases (Arabic grounded reply with English follow-up and reload; asset create/edit proposal Confirm with actual results and audit) and failed 5 cases after Groq Cloud returned HTTP 429 `rate_limit_exceeded` (confirmed by a status-only preflight after the run; the failed turns' per-request provider status was not logged). The asset status-change/soft-delete case's first status-change Confirm succeeded before the delete turn failed. No retry, fallback, mock, or skip was used; temporary data and users were cleaned up, no key leaked in logs or the disposable database, and isolated test processes were stopped. [TASK-082](TASK-082-assistant-e2e-ui-mechanics.md) remains `In progress`; [TASK-091](TASK-091-assistant-live-model-tests-local-serve.md) is `Blocked` awaiting Groq quota, and the 5 remaining browser live cases remain unverified.

### Targeted Chromium verification (2026-12-27)

Two additional cases passed on the real Groq model `openai/gpt-oss-120b`. Cancellation preserved the original asset name. Viewer writes were refused without changes and reads succeeded. Across runs, 4/7 browser cases have passed. Asset status change with soft delete, category CRUD and shared memory remain unverified in Chromium.

The initial setup attempt preceded backend readiness and failed before any model request. After health returned 200, ran `yarn test:e2e:assistant:live --grep "Cancel on a pending|Viewer write request" --max-failures=1` with `ASSISTANT_LIVE_INTERVAL_MS=45000`. Result 2/2 in 109.29 s. No 429 in this subset. Preflight reported seven remaining provider requests before the run. The remaining scenarios require at least seven more user turns plus tool continuations, so verification remains quota-blocked. No fallback or mock was used.

The isolated seed returned to 10,000 active assets, 10 categories, no active trial users, no conversations, memory or pending actions. No credential patterns found in the test logs. The isolated services and database were stopped. The earlier 4/4 backend result stands.

### Final live-flow verification update (2026-12-27)

The remaining three live browser cases passed under [TASK-091](TASK-091-assistant-live-model-tests-local-serve.md) against `openai/gpt-oss-120b`, bringing cumulative Chromium live coverage to **7/7**. Asset status-change and soft-delete (`34.5s`) and category create/edit/delete (`59.5s`) passed in the paced targeted run; the shared-memory case passed remember, recall, dialog, and clear assertions but hit a Playwright strict-mode violation at its Close click because the dialog has two buttons named `Close`, so the locator was changed to `dialog.getByRole("button", { name: "Close" }).first().click()` (matching `e2e/assistant.spec.ts`) and the case reran **1/1 passed** (`26.8s`). This was a test-only fix with no application code change. Cleanup, leak scans, and isolated teardown passed. [TASK-091](TASK-091-assistant-live-model-tests-local-serve.md) is `Done`, and [TASK-082](TASK-082-assistant-e2e-ui-mechanics.md) is `Done`.
