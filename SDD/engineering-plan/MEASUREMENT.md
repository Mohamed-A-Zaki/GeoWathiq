# Measurement Log and Capture Method

- **Status:** Approved — technical owner written approval recorded 2026-12-16
- **Date:** 2026-12-16
- **Baseline:** v2; v1 archived at tag `v1-baseline`
- **Inputs:** [PROCESS.md](../PROCESS.md), [PROJECT-TECHNICAL-SPEC.md](PROJECT-TECHNICAL-SPEC.md), [ESTIMATES.md](ESTIMATES.md), [DELIVERY-AND-OPERATIONS.md](DELIVERY-AND-OPERATIONS.md), [PRD-044](../prds/PRD-044-business-audit-and-technical-logging.md), [stage approval record](../open-questions/APPROVALS-2026-12-16.md)
- **Rule:** record actual values only; never invent or back-fill estimates as actuals. Where tooling did not expose a value, write `not available` and why.

## 1. What is measured

For each stage, deliverable, task, and review/rework cycle, record **separately** when possible:

| Dimension | Definition | How captured |
|---|---|---|
| Human time | Active time spent by a person reading, deciding, writing, reviewing, checking manually, or resolving issues (hours or minutes) | Manual timer/start-stop note or session timestamp difference logged by the human; marked as approximate if estimated from timestamps |
| AI time | Active wall-clock duration of AI agent work on the scope (including tool calls, generation, and self-checks), separated from human thinking/review time where possible | AI session start/end timestamps or tool timing output, recorded per session/task; if no timestamp is available, `not available` |
| Tool time | Time consumed by automated build/check commands (builds, type checks, linters, formatters, SDD checker, restore drills) not counted inside AI or human active work | Command start/end timestamps from terminal logs; summed per run; if not instrumented, `not available` |
| Total time | Elapsed cycle time for the scope from start to completion, noted separately from sum of active times | Wall-clock timestamps; overlaps between human/AI/tool time stated explicitly (e.g. human reviewing while tool runs) so total is interpretable |
| Tokens | Input/output/cache token counts for AI activity where the client/provider exposes them | AI client usage report/session summary; if not exposed, `not available` |
| Cost | Monetary cost = AI usage cost + paid tools/services + other direct costs, separated by human/vendor/tool source where applicable | Provider billing/usage statement or local pricing calculation from exposed tokens; local trial tools assumed no direct cost unless a paid service is actually used; if not exposed, `not available` |
| Rework | Time, tokens, cost, and count of repeated work caused by review findings, bugs, failed checks, changed decisions, or spec corrections (including human and AI rework separately where possible) | Link to review/failure record plus delta timestamps/tokens/cost; count of rework cycles |

## 2. Current recorded actuals (planning stages; implementation capture pending)

The work before this planning baseline was performed in earlier sessions without a structured measurement capture. To avoid fabricating figures, actual time, tokens, cost, and rework for those stages are recorded as `not available` with the reason; the logging method here starts now and applies to all future work.

| Date | Scope | Human time | AI time | Tool time | Total time | Tokens | Cost | Rework | Source / evidence |
|---|---|---|---|---|---|---|---|---|---|
| 2026-12-15 to 2026-12-16 | Business Analysis (38 answers, 47 PRD records, approval record) | Not available (not instrumented; human answers exist in session records) | Not available (not instrumented) | Not available (each session's tooling logs not retained in SDD) | Not available | Not available | Not available | Not separately tracked | [ANSWERS-2026-12-15.md](../open-questions/ANSWERS-2026-12-15.md), [ANSWERS-2026-12-16.md](../open-questions/ANSWERS-2026-12-16.md), [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md) |
| 2026-12-16 | Product Design package (design system `DS-001`–`DS-039`, impact review, interactive prototype) | Not available (not instrumented) | Not available (session duration/tokens not exposed to this record) | Not available (prototype JS syntax check ran; timing not captured) | Not available | Not available | Not available (no paid tool/service used; any AI plan cost not exposed) | Not separately tracked | [Product Design](../product-design/README.md), [prototype](../product-design/prototype/geo-wathiq-v2-prototype.html) |
| 2026-12-16 | Engineering Planning package (TDRs, DATABASE, ARCHITECTURE, engineering plan, tasks) | Not available (not instrumented) | Not available (session duration/tokens not exposed to this record) | Not available (checker runs not timed) | Not available | Not available | Not available (no paid tool/service; AI plan cost not exposed) | Not separately tracked (checker/consistency fixes not timed) | [engineering-plan/README.md](README.md), [tasks/README.md](../tasks/README.md) |
| 2026-12-16 | Stage approvals and review (Business Analysis, Product Design, and Engineering Planning approved 2026-12-16) | Not available (review time not instrumented) | Not applicable | Not applicable | Not available | Not applicable | Not applicable | Not available (not tracked) | [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md) |
| 2026-12-17 to 2026-12-18 | Implementation tasks (26 `Done`, [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md) and [TASK-029](../tasks/TASK-029-design-tokens-and-shared-primitives-visual-parity.md) `Ready`, 7 `Blocked`; see [tasks/README.md](../tasks/README.md); seven visual-parity task Q1s answered option A 2026-12-18 ([owner answer](../open-questions/ANSWERS-2026-12-18-parity-tasks-and-stage.md)) and all four features `Building`) | Not measured in this log (no per-task measurement blocks recorded yet) | Not measured | Not measured | Not measured | Not measured | Not measured | Not measured | Task implementation records under [tasks/](../tasks/README.md) record checks and results; measurement capture per this file is pending |

**Entry commitments:**

- Do not fill "not available" cells with guesses later unless a contemporaneous source (session export, billing statement, timestamped log) is found; if found, record the source and mark as reconstructed.
- When implementation starts, capture per-task actuals from the first task so calibration and process review have real data.

## 3. Future capture template (per task and stage)

Copy this block into the task's `Implementation record` (appended by `task-implementer` after completion) and roll the entries up in the table below. Times are hours/minutes; token/cost fields say `not available (reason)` when not exposed.

```text
### Measurement — TASK-NNN
| Dimension | Human | AI | Tool | Total / combined | Notes / source |
|---|---|---|---|---|---|
| Active time | ___ | ___ | ___ | ___ (overlap: ___) | timer/command/session timestamps |
| Tokens | n/a | ___ | n/a | ___ | client usage export / not available (reason) |
| Cost | ___ | ___ | ___ | ___ | provider bill/local calc / not available (reason) |
| Rework | ___ (count, time) | ___ (count, time) | ___ (count, time) | ___ | link to review finding/failed check |
Implementation cycle elapsed time: ___ (start timestamp → done timestamp)
```

Roll-up log for implementation (fill as tasks/stages complete; keep `not measured` until then):

| Date | Scope (stage/task) | Human time | AI time | Tool time | Total time | Tokens | Cost | Rework (time/count) | Source / evidence |
|---|---|---|---|---|---|---|---|---|---|
| 2026-12-16 | Product Design review (stage approved; review time not instrumented) | Not available (not instrumented) | n/a | n/a | Not available | n/a | Not available | Not available (not tracked) | [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md) |
| 2026-12-16 | Engineering Planning technical review (stage approved; review time not instrumented) | Not recorded | n/a | n/a | Not recorded | n/a | Not recorded | Not recorded | [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md) |
| Pending | Implementation tasks [TASK-001](../tasks/TASK-001-backend-app-foundation-and-security.md) to [TASK-028](../tasks/TASK-028-vite-dev-api-proxy.md), [TASK-029](../tasks/TASK-029-design-tokens-and-shared-primitives-visual-parity.md) to [TASK-035](../tasks/TASK-035-global-visual-check.md) (26 `Done`, [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md) and [TASK-029](../tasks/TASK-029-design-tokens-and-shared-primitives-visual-parity.md) `Ready`, 7 `Blocked` as of 2026-12-18) | Not measured | Not measured | Not measured | Not measured | Not measured | Not measured | Not measured | Roll-up rows to be recorded per task/cycle as work completes; no per-task measurement entries in this log yet |
| 2026-12-26 | [TASK-093](../tasks/TASK-093-assistant-direct-groq-runtime-swap.md) | Not recorded | Not recorded | Final Jest run 11.716 s | Not recorded | Not available | Not available | Two failed Jest runs corrected, lint corrected | Implementation record. Session totals unavailable. |
| 2026-12-26 | [TASK-091](../tasks/TASK-091-assistant-live-model-tests-local-serve.md) | Not recorded | Not recorded | Targeted Chromium 10.8 s, final Jest 6.014 s | Not recorded | Not available | Not available | Browser fixture and streaming assertion corrections | Implementation record, partial verification only |
| 2026-12-26 | [TASK-091](../tasks/TASK-091-assistant-live-model-tests-local-serve.md) paced run | Not recorded | Not recorded | Jest 512.296 s including pacing | Not recorded | Not available | Not available | Added language and forget diagnostics | 3 passed, 1 failed before new assertions |
| 2026-12-26 | [TASK-094](../tasks/TASK-094-assistant-forget-matching.md) | Not recorded | Not available | 74 passed in 3.95 s | Not recorded | Not available | Not available | Regression tests added | Implementation record |
| 2026-12-27 | [TASK-091](../tasks/TASK-091-assistant-live-model-tests-local-serve.md) Chromium | Not recorded | Not available | 109.29 s | Not recorded | Not available | Not available | One setup attempt before readiness | Cancel and Viewer 2/2 |
| 2026-12-27 | [TASK-100](../tasks/TASK-100-assistant-sse-event-test.md) | Not recorded | Not available | Assistant suite 41.58 s, typecheck 18.65 s, lint 9.88 s | Not recorded | Not available | Not available | One revision for comment handling | 158 assistant tests passed |
| 2026-12-27 | [TASK-101](../tasks/TASK-101-frontend-test-isolation.md) | Not recorded | Not available | Targeted 3.38 s, typecheck 8.08 s, lint 13.38 s, full 148.60 s and 141.11 s | Not recorded | Not available | Not available | One repeat with four workers | 16 targeted passed, 842/844 full |
| 2026-12-27 | [TASK-102](../tasks/TASK-102-restore-password-reset-notice.md) | Not recorded | Not available | Targeted 25.22 s, typecheck 45.64 s, lint 43.20 s, full 186.86 s | Not recorded | Not available | Not available | No code rework | 31 targeted passed, 843/844 full |
| 2026-12-27 | [TASK-103](../tasks/TASK-103-integration-schema-isolation.md) | Not recorded | Not available | Database 26.64 s and 56.419 s, seeds 43.547 s and 43.009 s, combined 96.214 s and 118.113 s | Not recorded | Not available | Not available | One revision for shared runner timeout | 39/39 combined passed |
| 2026-12-27 | [TASK-104](../tasks/TASK-104-platform-integration-fixtures.md) | Not recorded | Not available | Before 7.416 s, targeted 29.428 s and 26.069 s, common 28.12 s | Not recorded | Not available | Not available | One revision to type-safe matchers | 31/31 per runner |
| 2026-12-27 | [TASK-105](../tasks/TASK-105-backup-restore-integration.md) | Not recorded | Not available | Targeted 68.816 s and 103.669 s, full 456.203 s and 410.881 s | Not recorded | Not available | Not available | One revision for file handle cleanup | 289/289 integration, 145/145 unit |
| 2026-12-27 | [TASK-113](../tasks/TASK-113-align-stale-e2e-specs-and-performance-harness.md) (project-wide Fix, test/harness alignment) | Not recorded | Not available | Targeted 5.7 m; full matrix 456.4 s; a11y ~1.8 m; mobile 2.8 s; performance 98.5 s (final-tree runs shared with [TASK-112](../tasks/TASK-112-management-list-regression-checks.md), not double-counted) | Not recorded | Not available (no usage view) | Not available | One Edge sidebar assertion fix cycle; repeat 10/10 | Implementation record, `task113-*` logs |
| 2026-12-27 | [TASK-112](../tasks/TASK-112-management-list-regression-checks.md) ([FEAT-006](../features/FEAT-006-account-category-search.md) checkpoint) | Not recorded | Not available | Final-tree full matrix 456.4 s; a11y ~1.8 m; mobile 2.8 s; performance 98.5 s (shared evidence with [TASK-113](../tasks/TASK-113-align-stale-e2e-specs-and-performance-harness.md)) | Not recorded | Not available (no usage view) | Not available | One owner-routed Fix cycle plus one Edge repeat rerun | Implementation record, `task113-*`, `perf-final/` |
| 2026-12-27 | [TASK-114](../tasks/TASK-114-remove-all-testing-tooling-and-evidence.md) (project-wide Refactor: remove all testing tooling/evidence) | Not recorded | Not available | Backend build 32.9 s, typecheck 2.6 s, lint 24.3 s, format check 3.8 s; frontend typecheck 26.4 s, lint 37.4 s, format check 5.8 s, build 20.2 s | Not recorded | Not available (no usage view) | Not available | One backend format-check fix cycle (`endOfLine: auto`) and one preview smoke rerun on a free port | Implementation record |
| 2026-12-27 | [TASK-115](../tasks/TASK-115-apply-no-testing-policy-to-sdd-docs-and-skills.md) (project-wide Build: apply no-testing policy to SDD docs and skills) | Not recorded | Not available | Final SDD checker: linkify 0.6 s, index 0.3 s, check 3.3 s; mirror comparison and active-test scan not timed | Not recorded | Not available (no usage view) | Not available | Link/index validation reruns after status and removed-link cleanup; exact count/time not recorded | Implementation record |

## 4. Capture procedure

1. **Before a task or stage starts:** record start timestamp (UTC/local with zone) and tool/model/session identifier if available; note whether measurement is manual or timestamp-derived.
2. **During work:** keep human active time, AI session time, and command/tool time distinguishable; when a human reviews AI output concurrently, record both and state the overlap in the total column so total time is not double-counted.
3. **Tool runs:** capture start/end and outcome for migrations, builds, lint/format/type-check, SDD checker, and restore drill; tool time is summed separately even when triggered by AI (label actor vs tool duration). Manual checks in the running app are recorded under human time.
4. **Tokens/cost:** export or note provider usage per AI session where exposed; if the client has no usage view, record `not available (no usage view)` rather than estimating. For any paid tool/service, attach receipt or pricing calculation; if none used, record 0 direct cost with that basis only after confirming.
5. **Rework accounting:** every review finding, failed check, bug fix, or spec correction that causes repeated work gets a row/link with time/tokens/cost delta and cycle count; rework is not merged into first-pass time. If the same change spans human and AI, split by actor where possible.
6. **Stage/approval logging:** owner review time and approval turnaround are human time; record who/when/channel in the approval record and measurement table once provided. Approval waiting time is not AI or tool time.
7. **Weekly/rollup check:** at each feature completion or stage gate, verify every completed task has measurement entries (or an explicit `not available` with reason), sum totals, and compare to [ESTIMATES.md](ESTIMATES.md) ranges for calibration. Discrepancies are reviewed, not hidden.
8. **Privacy:** never record secrets, passwords, cookies, tokens, or personal credentials in measurement files; token counts and costs only.

## 5. Reporting and review

- **Task record:** each completed task's `Implementation record` includes the measurement block; missing measurement is noted in review findings.
- **Feature/stage rollup:** totals by feature and stage are maintained in the table above, separating human/AI/tool/total where possible and reporting rework separately from first-pass effort.
- **Calibration feed:** actuals feed estimate calibration ([ESTIMATES.md §6](ESTIMATES.md#6-calibration-rules)) and process improvement; they do not retroactively change approved specs.
- **Known limitation:** the pre-implementation stages are recorded as `not available`; the first measured scope is owner review from 2026-12-16 onward and all implementation tasks. This limitation is acknowledged rather than filled with invented numbers.

## 6. Open items

- This measurement method and template are Approved with the Engineering Planning stage (technical owner, 2026-12-16; [approval record](../open-questions/APPROVALS-2026-12-16.md)). Actual values remain `not available` until captured; no numbers are invented or back-filled from estimates.
- Whether the AI client can export per-session token/time/cost automatically is unknown at planning time; if not available, the `not available (reason)` convention applies and can be revisited when tooling supports export.

## 2026-12-27 business analysis for [FEAT-006](../features/FEAT-006-account-category-search.md)

Human input covered three choices in one answer. AI work covered three product decisions and review scenarios. Tools checked records and tracker alignment. Human, AI, tool and total duration, tokens, cost and rework are not available because no complete session measurements were captured. No implementation.

## [FEAT-006](../features/FEAT-006-account-category-search.md) design and engineering review draft | 2026-12-27

Human: one written Business Analysis approval. AI: one review model, one technical proposal and five work estimates. Tool: synthetic DOM checks passed for paging, role/status filtering, partial search, zero counts, missing description, language change, and invalid count and date ranges. Rework: corrected decision formatting and feature index status during validation. Human, AI, tool and total time, token and cost measurements are unavailable. The estimated engineering hours are future effort, not actuals.

## [FEAT-006](../features/FEAT-006-account-category-search.md) formal planning | 2026-12-27

One written owner response approved both stages and three technical choices. Five task records prepared. Corrected range punctuation in the estimates. Human, AI, tool and total time, tokens and cost unavailable. No implementation work.

## [EPIC-002](../epics/EPIC-002-ui-ux-enhancement.md) Product Design visual review | 2026-12-27

Human: recorded written answers Q1–Q16 and D1–D6, Business Analysis approval, and the Product Design visual-review approval on 2026-12-27 (owner review time not captured). AI: translated the approved PRDs and answers into [DS-056](../design-system/README.md#ds-056) to [DS-067](../design-system/README.md#ds-067) decisions, updated the design-system contract documents, wrote the [visual review package](../product-design/EPIC-002-visual-review.md), and built the self-contained [interactive prototype](../product-design/prototype/epic-002-ui-ux-enhancement.html). Tool: Node syntax check of the prototype's inline script and SDD checker `linkify`/`index`/`check`. Human, AI, tool, and total duration, tokens, and cost are not available because no complete session measurements were captured. Rework: prototype script/CSS fixes found during manual review and link/index corrections during validation (counts and time not tracked). No application code, tests, migrations, or implementation work.


## 2026-12-27 - UI/UX planning

[EPIC-002 planning](EPIC-002.md) produced four feature specifications and 15 blocked tasks. Human, AI, tool and total time, tokens, cost and rework were not separately metered. No implementation effort is included.

2026-12-27 - [TASK-116](../tasks/TASK-116-collapse-preferences.md). Frontend tool durations reported by Yarn total 87.54 seconds. Corrected feature index alignment. Human, AI and overall time, rework duration, tokens and cost unavailable.

2026-12-27 - [TASK-117](../tasks/TASK-117-adaptive-navigation.md) and [TASK-118](../tasks/TASK-118-readonly-account.md) final successful Yarn commands took 16.91 and 16.54 seconds respectively. Rework included separating the media hook and fixing locale encoding. Browser access failed twice. Other tool, human, AI, total time, rework duration, token and cost figures unavailable.

2026-12-27 - [TASK-117](../tasks/TASK-117-adaptive-navigation.md) active cue rework and [TASK-119](../tasks/TASK-119-topbar-account-menu.md) implementation. Final Yarn verification durations were 96.01 and 17.46 seconds respectively. Manual preview covered both roles. Human, AI, total time, tokens, costs and separate rework duration unavailable.

### 2026-12-27 - [TASK-120](../tasks/TASK-120-asset-filter-panel.md)
AI implementation and local checks in progress. One lint correction. Production build took 6.72 seconds including type compilation. Human time, total time, tokens and cost unavailable.

### 2026-12-27 - [TASK-123](../tasks/TASK-123-map-filter-overlay.md)
AI implementation and checks. Frontend build took 6.62 seconds. Manual review pending. Total time, tokens and cost unavailable.

### 2026-12-27 - [FEAT-008](../features/FEAT-008-content-first-list-and-map-layouts.md) integrated review
Account, category and details builds took 6.80, 6.80 and 6.73 seconds. Shared portal correction rebuilt in 6.78 seconds. Rework included JSX whitespace and the desktop portal. Partial Arabic manual review recorded in the feature. Human and AI totals, tokens and cost unavailable.

### 2026-12-27 - [FEAT-009](../features/FEAT-009-dashboard-charts-and-filters.md)
Backend production build 2.34 seconds. Frontend final build Vite phase 3.19 seconds. Lazy chart chunk 116.55 kB gzip, main chunk 525.53 kB gzip. Build time does not measure page load. Rework: DTO boundary, assistant compatibility, stale development watcher and missing React peer dependency. Manual review partial. Total human/AI time, tokens and cost unavailable.

### 2026-12-28 - [FEAT-010](../features/FEAT-010-assistant-workspace-and-structured-replies.md) and prerequisite fix
Frontend builds for the rail, rendering and final copy control took 11.97, 12.07 and 16.46 seconds. Markdown backend build took 4.71 seconds. Rework: explicit accessible button name after manual inspection. Combined manual review partial. Total time, tokens and cost unavailable.

2026-12-28 - Additional manual review of [FEAT-010](../features/FEAT-010-assistant-workspace-and-structured-replies.md) covered keyboard copy feedback, RTL layout, persistence and account isolation. No code rework. Time, token and cost totals unavailable.

### 2026-12-28 - [TASK-131](../tasks/TASK-131-ui-consistency.md)
Type checking 6.07s, lint 7.88s, production build 11.12s. Corrected design record indexing before implementation. Manual review pending. Total human and AI time, tokens and cost unavailable.

2026-12-28 - [TASK-131](../tasks/TASK-131-ui-consistency.md) preview review at two widths, Arabic and English. No code rework. Browser matrix and performance pending. Time and cost unavailable.
