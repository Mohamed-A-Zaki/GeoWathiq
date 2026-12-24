# SDD: specs and plan (v2 baseline)

This folder holds the v2 specifications and plan. The baseline reset and written-confirmation gate are recorded in [PROCESS.md](PROCESS.md); v1 work is preserved at tag `v1-baseline`.

The v1 baseline (37 PRDs, the full design set, 92 tasks, and the prototype) is archived at tag [`v1-baseline`](https://github.com/Mohamed-A-Zaki/GeoWathiq/tree/v1-baseline). Nothing in v1 is deleted.

**Current state (updated 2026-12-19):** the business owner recorded written approval of the **Business Analysis** and **Product Design** stages, and the technical owner approved **Engineering Planning & Technical Specifications**, all on 2026-12-16 in [open-questions/APPROVALS-2026-12-16.md](open-questions/APPROVALS-2026-12-16.md). All 38 business questions were answered ([first batch 2026-12-15](open-questions/ANSWERS-2026-12-15.md), [second batch 2026-12-16](open-questions/ANSWERS-2026-12-16.md), including directions D-01 to D-05), and [BUSINESS-ANALYSIS.md](BUSINESS-ANALYSIS.md) maps the brief, non-functional requirements, limits, targets, and security to approved records. The product decisions in [`prds/`](prds/README.md) are **48 records: 43 Approved, 0 Not approved, 5 Superseded**; [PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md) supersedes [PRD-012](prds/PRD-012-account-core-fields.md), the other supersessions remain traceable, and [PRD-048](prds/PRD-048-asset-search-relevance-ordering.md) adds approved search relevance ordering from the [2026-12-16 additions answers](open-questions/ANSWERS-2026-12-16-additions.md). Implementation is in progress: 39 of 42 tasks are `Done`, [TASK-024](tasks/TASK-024-local-trial-delivery-runbook.md) and [TASK-033](tasks/TASK-033-categories-visual-parity.md) are `In progress`, and [TASK-035](tasks/TASK-035-global-visual-check.md) is `Blocked` ([tasks/README.md](tasks/README.md)); all four features are `Building` after the technical owner's written stage decision on 2026-12-18 ([owner answer](open-questions/ANSWERS-2026-12-18-parity-tasks-and-stage.md)).

**Stage status (updated 2026-12-18):**

- **Product Design:** independent stage after Business Analysis; the visual language, tokens, component guidance, accessibility/RTL notes, and interactive prototype are in [product-design/README.md](product-design/README.md) and [the prototype](product-design/prototype/geo-wathiq-v2-prototype.html). Approved by the client / business owner on 2026-12-16 through written direction recorded in [APPROVALS-2026-12-16.md](open-questions/APPROVALS-2026-12-16.md). All 40 design-system decisions ([design-system/README.md](design-system/README.md), [DS-001](design-system/README.md#ds-001) to [DS-040](design-system/README.md#ds-040)) are `Approved`: `DS-001` to `DS-039` on 2026-12-16 and [DS-040](design-system/README.md#ds-040) on 2026-12-18 in [ANSWERS-2026-12-18-visual-parity.md](open-questions/ANSWERS-2026-12-18-visual-parity.md), superseding [DS-011](design-system/README.md#ds-011).
- **Engineering Planning & Technical Specifications:** approved by the technical owner on 2026-12-16 ([approval record](open-questions/APPROVALS-2026-12-16.md)), using the v1-baseline technical designs and Option A adapted only where approved v2 PRDs require adjustment. The approval covers the 22 initial technical decisions ([tdrs/README.md](tdrs/README.md), [TDR-001](tdrs/TDR-001-typescript.md) to [TDR-022](tdrs/TDR-022-validation-and-input-limits.md), all `Approved`; [TDR-014](tdrs/TDR-014-stateless-jwt-cookie.md) records Option A: stateless JWT in an HttpOnly cookie with per-request account/role lookup, 30-minute idle timeout and 8-hour absolute lifetime), the database design ([DATABASE.md](DATABASE.md), [DB-001](DATABASE.md#db-001) to [DB-018](DATABASE.md#db-018), all `Approved`), the architecture ([ARCHITECTURE.md](ARCHITECTURE.md), [ARCH-001](ARCHITECTURE.md#arch-001) to [ARCH-044](ARCHITECTURE.md#arch-044), all `Approved`), and the 10-file [engineering plan](engineering-plan/README.md), all `Approved`. The technical owner's [2026-12-16 additions answers](open-questions/ANSWERS-2026-12-16-additions.md) also approve [TDR-023](tdrs/TDR-023-quality-matrix-test-execution.md) (risk-based quality matrix and checkpoint test execution) and [TDR-024](tdrs/TDR-024-search-relevance-sort-contract.md) (asset list `sort=relevance` API contract); all 24 TDRs are `Approved`. Product Design and all DS decisions were approved separately on 2026-12-16 in the Product Design stage recorded there. Task execution decisions were approved separately on 2026-12-17 in [open-questions/ANSWERS-2026-12-17-tasks.md](open-questions/ANSWERS-2026-12-17-tasks.md); task readiness also depends on each task's dependencies and the execution gate in [tasks/README.md](tasks/README.md#6-execution-gate).
- **Tasks and implementation:** all 27 original tasks' Q1 planning decisions were answered in writing with option A on 2026-12-17 ([open-questions/ANSWERS-2026-12-17-tasks.md](open-questions/ANSWERS-2026-12-17-tasks.md)); [TASK-028](tasks/TASK-028-vite-dev-api-proxy.md) was answered on 2026-12-18. The visual-parity route A answer on 2026-12-18 ([record](open-questions/ANSWERS-2026-12-18-visual-parity.md)) approved [DS-040](design-system/README.md#ds-040) and added [TASK-029](tasks/TASK-029-design-tokens-and-shared-primitives-visual-parity.md) to [TASK-035](tasks/TASK-035-global-visual-check.md). On 2026-12-18 the technical owner answered Q1 for the seven visual-parity tasks (option A) and advanced all four features to `Building` in writing ([owner answer](open-questions/ANSWERS-2026-12-18-parity-tasks-and-stage.md)). **Latest status (2026-12-19):** 39 of 42 tasks are `Done` (including [TASK-023](tasks/TASK-023-test-harness-and-measurement.md), the visual-parity tasks [TASK-029](tasks/TASK-029-design-tokens-and-shared-primitives-visual-parity.md) to [TASK-032](tasks/TASK-032-accounts-visual-parity.md) and [TASK-034](tasks/TASK-034-map-foundation-visual-parity.md), and Fix tasks [TASK-036](tasks/TASK-036-exclude-route-test-files-from-glob.md) to [TASK-042](tasks/TASK-042-reduce-search-debounce-latency.md); implementation records in their files); [TASK-024](tasks/TASK-024-local-trial-delivery-runbook.md) and [TASK-033](tasks/TASK-033-categories-visual-parity.md) are `In progress` ([TASK-024](tasks/TASK-024-local-trial-delivery-runbook.md) claimed on thread `main` on 2026-12-19; [TASK-033](tasks/TASK-033-categories-visual-parity.md) has count-free parity delivered and count-dependent parts deferred to a follow-up); [TASK-035](tasks/TASK-035-global-visual-check.md) is `Blocked` until [TASK-033](tasks/TASK-033-categories-visual-parity.md) is `Done` ([tasks/README.md](tasks/README.md)). Application code and tests exist for the Done tasks; all four features are `Building`.
- **Measurement:** actual time, tokens, cost, and rework capture is defined in [engineering-plan/MEASUREMENT.md](engineering-plan/MEASUREMENT.md); pre-implementation actuals are honestly marked `Not available`.

## Project map

<!-- sdd:index:start -->
| # | Step | Output | Items | Approved | Not approved | Blocked | Gate |
|---|---|---|---|---|---|---|---|
| 1 | PRDs | [`prds/README.md`](prds/README.md) | 58 | 52 | 0 | 0 | passed |
| 2 | TDRs | [`tdrs/README.md`](tdrs/README.md) | 33 | 33 | 0 | 0 | passed |
| 3 | Database Design | [`DATABASE.md`](DATABASE.md) | 23 | 23 | 0 | 0 | passed |
| 4 | Design System | [`design-system/README.md`](design-system/README.md) | 54 | 53 | 0 | 0 | passed |
| 5 | Architecture | [`ARCHITECTURE.md`](ARCHITECTURE.md) | 64 | 64 | 0 | 0 | passed |
| 6 | Tasks | [`tasks/README.md`](tasks/README.md) | 82 | 8 ready / 73 done | 0 | 0 | passed |
| 7 | Implementation | code at the project root | - | - | - | - | tracked per task in [`tasks/README.md`](tasks/README.md) |

| Epic | Status | Features done/total |
|---|---|---|
| [EPIC-001](epics/EPIC-001-geowathiq-v2-field-asset-registry.md) GeoWathiq v2 field asset registry | Done | 4/4 |

| Feature | Status | PRDs | Tasks done/total | Next |
|---|---|---|---|---|
| [FEAT-001](features/FEAT-001-foundation-access.md) Foundation access | Done | 9/9 | 18/18 | - |
| [FEAT-002](features/FEAT-002-asset-registry.md) Asset registry | Done | 18/18 | 11/11 | - |
| [FEAT-003](features/FEAT-003-geo-map.md) Interactive map | Done | 3/3 | 5/5 | - |
| [FEAT-004](features/FEAT-004-dashboard.md) Dashboard | Done | 5/5 | 2/2 | - |
| [FEAT-005](features/FEAT-005-ai-assistant.md) AI assistant | Building | 8/8 | 14/23 | implement [TASK-075](tasks/TASK-075-assistant-api-client-and-streaming-hooks.md) |

Generated by `sdd_check.py index` on 2026-12-25. Do not edit between the markers.
<!-- sdd:index:end -->

## Where things are

| What | Where |
|---|---|
| Process record (baseline reset) | [PROCESS.md](PROCESS.md) |
| Business brief (source) | [BUSINESS-BRIEF.md](BUSINESS-BRIEF.md) |
| Business analysis (coverage and completeness review) | [BUSINESS-ANALYSIS.md](BUSINESS-ANALYSIS.md) |
| Client confirmation register (English) | [open-questions/CLIENT-CONFIRMATION.md](open-questions/CLIENT-CONFIRMATION.md) |
| Client confirmation register (Arabic) | [open-questions/CLIENT-CONFIRMATION.ar.md](open-questions/CLIENT-CONFIRMATION.ar.md) |
| Epics | [epics/README.md](epics/README.md) ([EPIC-001](epics/EPIC-001-geowathiq-v2-field-asset-registry.md), `Active`; all four features belong to it) |
| Features | [features/README.md](features/README.md) ([FEAT-001](features/FEAT-001-foundation-access.md) to [FEAT-004](features/FEAT-004-dashboard.md), `Building`) |
| Product decisions | [prds/README.md](prds/README.md) (43 Approved, 5 Superseded) |
| Technical decisions | [tdrs/README.md](tdrs/README.md) ([TDR-001](tdrs/TDR-001-typescript.md) to [TDR-024](tdrs/TDR-024-search-relevance-sort-contract.md), Approved) |
| Data model | [DATABASE.md](DATABASE.md) ([DB-001](DATABASE.md#db-001) to [DB-018](DATABASE.md#db-018), Approved) |
| Visual language and components | [design-system/README.md](design-system/README.md) ([DS-001](design-system/README.md#ds-001) to [DS-040](design-system/README.md#ds-040); `DS-001` to `DS-039` Approved 2026-12-16, `DS-040` Approved 2026-12-18 superseding `DS-011`) and [product-design/README.md](product-design/README.md) (Approved 2026-12-16) |
| Structure and dependency rules | [ARCHITECTURE.md](ARCHITECTURE.md) ([ARCH-001](ARCHITECTURE.md#arch-001) to [ARCH-044](ARCHITECTURE.md#arch-044), Approved) |
| Engineering plan | [engineering-plan/README.md](engineering-plan/README.md) (10 planning files, Approved) |
| Test specification overview | [engineering-plan/TEST-SPEC.md](engineering-plan/TEST-SPEC.md) (derived Option A index; [owner direction](open-questions/ANSWERS-2026-12-16-test-spec.md); approved sources remain authoritative) |
| Task plan | [tasks/README.md](tasks/README.md) (42 tasks: 39 Done, 0 Ready, 2 In progress, 1 Blocked; original 27 Q1 answered option A 2026-12-17, [TASK-028](tasks/TASK-028-vite-dev-api-proxy.md) answered 2026-12-18, visual-parity route A and seven parity task Q1 answers 2026-12-18; [TASK-024](tasks/TASK-024-local-trial-delivery-runbook.md) and [TASK-033](tasks/TASK-033-categories-visual-parity.md) In progress, [TASK-035](tasks/TASK-035-global-visual-check.md) Blocked) |
| Stage approvals | [open-questions/APPROVALS-2026-12-16.md](open-questions/APPROVALS-2026-12-16.md) |
| Task approval answers | [open-questions/ANSWERS-2026-12-17-tasks.md](open-questions/ANSWERS-2026-12-17-tasks.md) (27 tasks, Q1 option A; [TASK-028](tasks/TASK-028-vite-dev-api-proxy.md) answered 2026-12-18 in its task record) |
| Visual-parity route answer | [open-questions/ANSWERS-2026-12-18-visual-parity.md](open-questions/ANSWERS-2026-12-18-visual-parity.md) (`DS-040` approved 2026-12-18, superseding `DS-011`; parity tasks `TASK-029` to `TASK-035` added) |
| Visual-parity task answers and stage decision | [open-questions/ANSWERS-2026-12-18-parity-tasks-and-stage.md](open-questions/ANSWERS-2026-12-18-parity-tasks-and-stage.md) (seven parity task Q1s option A 2026-12-18; `TASK-029` `Ready`; `TASK-030` to `TASK-035` `Blocked` on dependencies; all four features moved to `Building`) |
| GitHub tracker settings | [tracker.md](tracker.md) (enabled 2026-12-17; [EPIC-001](epics/EPIC-001-geowathiq-v2-field-asset-registry.md), features, and tasks mirrored) |

## The confirmation rule

A decision is `Approved` only when its owner's written answer is recorded (who, date, channel, answer). Agent recommendations, chat summaries, and silence are not decisions. See [PROCESS.md](PROCESS.md#the-confirmation-gate).

## Archive

The v1 records are not in this working tree. To read them, open the [`v1-baseline`](https://github.com/Mohamed-A-Zaki/GeoWathiq/tree/v1-baseline) tag on GitHub, or locally:

```bash
git show v1-baseline:SDD/prds/README.md
git switch v1-baseline
```

Do not edit archived records.
