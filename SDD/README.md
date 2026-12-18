# SDD: specs and plan (v2 baseline)

This folder holds the v2 specifications and plan. The baseline reset and written-confirmation gate are recorded in [PROCESS.md](PROCESS.md); v1 work is preserved at tag `v1-baseline`.

The v1 baseline (37 PRDs, the full design set, 92 tasks, and the prototype) is archived at tag [`v1-baseline`](https://github.com/Mohamed-A-Zaki/GeoWathiq/tree/v1-baseline). Nothing in v1 is deleted.

**Current state (updated 2026-12-17):** the business owner recorded written approval of the **Business Analysis** and **Product Design** stages, and the technical owner approved **Engineering Planning & Technical Specifications**, all on 2026-12-16 in [open-questions/APPROVALS-2026-12-16.md](open-questions/APPROVALS-2026-12-16.md). All 38 business questions were answered ([first batch 2026-12-15](open-questions/ANSWERS-2026-12-15.md), [second batch 2026-12-16](open-questions/ANSWERS-2026-12-16.md), including directions D-01 to D-05), and [BUSINESS-ANALYSIS.md](BUSINESS-ANALYSIS.md) maps the brief, non-functional requirements, limits, targets, and security to approved records. The product decisions in [`prds/`](prds/README.md) are **48 records: 43 Approved, 0 Not approved, 5 Superseded**; [PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md) supersedes [PRD-012](prds/PRD-012-account-core-fields.md), the other supersessions remain traceable, and [PRD-048](prds/PRD-048-asset-search-relevance-ordering.md) adds approved search relevance ordering from the [2026-12-16 additions answers](open-questions/ANSWERS-2026-12-16-additions.md).

**Stage status (2026-12-16):**

- **Product Design:** independent stage after Business Analysis; the visual language, tokens, component guidance, accessibility/RTL notes, and interactive prototype are in [product-design/README.md](product-design/README.md) and [the prototype](product-design/prototype/geo-wathiq-v2-prototype.html). Approved by the client / business owner on 2026-12-16 through written direction recorded in [APPROVALS-2026-12-16.md](open-questions/APPROVALS-2026-12-16.md). All 39 design-system decisions ([design-system/README.md](design-system/README.md), [DS-001](design-system/README.md#ds-001) to [DS-039](design-system/README.md#ds-039)) are `Approved`.
- **Engineering Planning & Technical Specifications:** approved by the technical owner on 2026-12-16 ([approval record](open-questions/APPROVALS-2026-12-16.md)), using the v1-baseline technical designs and Option A adapted only where approved v2 PRDs require adjustment. The approval covers the 22 initial technical decisions ([tdrs/README.md](tdrs/README.md), [TDR-001](tdrs/TDR-001-typescript.md) to [TDR-022](tdrs/TDR-022-validation-and-input-limits.md), all `Approved`; [TDR-014](tdrs/TDR-014-stateless-jwt-cookie.md) records Option A: stateless JWT in an HttpOnly cookie with per-request account/role lookup, 30-minute idle timeout and 8-hour absolute lifetime), the database design ([DATABASE.md](DATABASE.md), [DB-001](DATABASE.md#db-001) to [DB-018](DATABASE.md#db-018), all `Approved`), the architecture ([ARCHITECTURE.md](ARCHITECTURE.md), [ARCH-001](ARCHITECTURE.md#arch-001) to [ARCH-044](ARCHITECTURE.md#arch-044), all `Approved`), and the 10-file [engineering plan](engineering-plan/README.md), all `Approved`. The technical owner's [2026-12-16 additions answers](open-questions/ANSWERS-2026-12-16-additions.md) also approve [TDR-023](tdrs/TDR-023-quality-matrix-test-execution.md) (risk-based quality matrix and checkpoint test execution) and [TDR-024](tdrs/TDR-024-search-relevance-sort-contract.md) (asset list `sort=relevance` API contract); all 24 TDRs are `Approved`. Product Design and all DS decisions were approved separately on 2026-12-16 in the Product Design stage recorded there. Task execution decisions were approved separately on 2026-12-17 in [open-questions/ANSWERS-2026-12-17-tasks.md](open-questions/ANSWERS-2026-12-17-tasks.md); task readiness also depends on each task's dependencies and the execution gate in [tasks/README.md](tasks/README.md#6-execution-gate).
- **Tasks and implementation:** on 2026-12-17 the technical owner answered Q1 for all 27 tasks in writing with option A (proceed as planned), recorded in [open-questions/ANSWERS-2026-12-17-tasks.md](open-questions/ANSWERS-2026-12-17-tasks.md). [TASK-001](tasks/TASK-001-backend-app-foundation-and-security.md) and [TASK-003](tasks/TASK-003-frontend-platform-foundation.md) have no dependencies and are `Ready`; the other 25 tasks ([tasks/README.md](tasks/README.md)) are `Blocked` until their listed dependencies are `Done`. No application code has started; starting a task requires the execution gate, and the four features remain `Planning` ([FEAT-001](features/FEAT-001-foundation-access.md) to [FEAT-004](features/FEAT-004-dashboard.md)) pending the next stage decision.
- **Measurement:** actual time, tokens, cost, and rework capture is defined in [engineering-plan/MEASUREMENT.md](engineering-plan/MEASUREMENT.md); pre-implementation actuals are honestly marked `Not available`.

## Project map

<!-- sdd:index:start -->
| # | Step | Output | Items | Approved | Not approved | Blocked | Gate |
|---|---|---|---|---|---|---|---|
| 1 | PRDs | [`prds/README.md`](prds/README.md) | 48 | 43 | 0 | 0 | passed |
| 2 | TDRs | [`tdrs/README.md`](tdrs/README.md) | 24 | 24 | 0 | 0 | passed |
| 3 | Database Design | [`DATABASE.md`](DATABASE.md) | 18 | 18 | 0 | 0 | passed |
| 4 | Design System | [`design-system/README.md`](design-system/README.md) | 40 | 39 | 0 | 0 | passed |
| 5 | Architecture | [`ARCHITECTURE.md`](ARCHITECTURE.md) | 44 | 44 | 0 | 0 | passed |
| 6 | Tasks | [`tasks/README.md`](tasks/README.md) | 35 | 1 ready / 20 done | 0 | 14 | open (14 pending) |
| 7 | Implementation | code at the project root | - | - | - | - | tracked per task in [`tasks/README.md`](tasks/README.md) |

| Epic | Status | Features done/total |
|---|---|---|
| [EPIC-001](epics/EPIC-001-geowathiq-v2-field-asset-registry.md) GeoWathiq v2 field asset registry | Active | 0/4 |

| Feature | Status | PRDs | Tasks done/total | Next |
|---|---|---|---|---|
| [FEAT-001](features/FEAT-001-foundation-access.md) Foundation access | Planning | 9/9 | 12/16 | ready for Building |
| [FEAT-002](features/FEAT-002-asset-registry.md) Asset registry | Planning | 17/17 | 5/10 | ready for Building |
| [FEAT-003](features/FEAT-003-geo-map.md) Interactive map | Planning | 3/3 | 1/3 | ready for Building |
| [FEAT-004](features/FEAT-004-dashboard.md) Dashboard | Planning | 5/5 | 1/2 | ready for Building |

Generated by `sdd_check.py index` on 2026-12-18. Do not edit between the markers.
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
| Features | [features/README.md](features/README.md) ([FEAT-001](features/FEAT-001-foundation-access.md) to [FEAT-004](features/FEAT-004-dashboard.md), `Planning`) |
| Product decisions | [prds/README.md](prds/README.md) (43 Approved, 5 Superseded) |
| Technical decisions | [tdrs/README.md](tdrs/README.md) ([TDR-001](tdrs/TDR-001-typescript.md) to [TDR-024](tdrs/TDR-024-search-relevance-sort-contract.md), Approved) |
| Data model | [DATABASE.md](DATABASE.md) ([DB-001](DATABASE.md#db-001) to [DB-018](DATABASE.md#db-018), Approved) |
| Visual language and components | [design-system/README.md](design-system/README.md) ([DS-001](design-system/README.md#ds-001) to [DS-039](design-system/README.md#ds-039), Approved 2026-12-16) and [product-design/README.md](product-design/README.md) (Approved 2026-12-16) |
| Structure and dependency rules | [ARCHITECTURE.md](ARCHITECTURE.md) ([ARCH-001](ARCHITECTURE.md#arch-001) to [ARCH-044](ARCHITECTURE.md#arch-044), Approved) |
| Engineering plan | [engineering-plan/README.md](engineering-plan/README.md) (10 planning files, Approved) |
| Test specification overview | [engineering-plan/TEST-SPEC.md](engineering-plan/TEST-SPEC.md) (derived Option A index; [owner direction](open-questions/ANSWERS-2026-12-16-test-spec.md); approved sources remain authoritative) |
| Task plan | [tasks/README.md](tasks/README.md) (27 tasks: 2 Ready, 25 Blocked until dependencies are Done; Q1 answered option A on 2026-12-17) |
| Stage approvals | [open-questions/APPROVALS-2026-12-16.md](open-questions/APPROVALS-2026-12-16.md) |
| Task approval answers | [open-questions/ANSWERS-2026-12-17-tasks.md](open-questions/ANSWERS-2026-12-17-tasks.md) (27 tasks, Q1 option A) |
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
