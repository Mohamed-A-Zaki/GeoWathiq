# Owner answer — visual-parity tasks and feature stage advancement — 2026-12-18

- **Status:** Recorded
- **Date:** 2026-12-18
- **Answered by:** Technical owner (project owner in the OpenCode session)
- **Channel:** Written choice answers in the OpenCode session (structured choice prompts)
- **Related:** [Tasks](../tasks/README.md), [Features](../features/README.md), [Design system](../design-system/README.md), [Product Design](../product-design/README.md), [Visual-parity route answer](ANSWERS-2026-12-18-visual-parity.md), [Task planning answer](ANSWERS-2026-12-17-tasks.md), [Stage approvals](APPROVALS-2026-12-16.md)
- **Baseline:** v2 visual-parity planning and execution after the 2026-12-18 route A answer ([ANSWERS-2026-12-18-visual-parity.md](ANSWERS-2026-12-18-visual-parity.md)) and the 2026-12-17 task planning answer ([ANSWERS-2026-12-17-tasks.md](ANSWERS-2026-12-17-tasks.md)); those records and the earlier stage approvals are unchanged.

> A recommendation is not a decision. The answers below are the technical owner's written choices for the seven visual-parity tasks' Q1 planning questions and for advancing the four features from `Planning` to `Building`. They do not mark any task `Done` or change any product, technical, data, design-system, or architecture decision.

## Questions

1. For each task [TASK-029](../tasks/TASK-029-design-tokens-and-shared-primitives-visual-parity.md) to [TASK-035](../tasks/TASK-035-global-visual-check.md): Should the task be executed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040)?
2. Should the four features ([FEAT-001](../features/FEAT-001-foundation-access.md) to [FEAT-004](../features/FEAT-004-dashboard.md)) advance from `Planning` to `Building` now, with their gates ready for `Building`?

## Options offered and your choice

### Seven visual-parity task Q1 questions

| # | Option | Your choice |
|---|---|---|
| A | Proceed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040) (Recommended) | ✅ |
| B | Request changes to the plan before approval | |
| C | Not decided yet | |

**Exact written answer (each of the seven task questions):** "المتابعة كما هو مخطط (موصى به)"

**Outcome:** Option A chosen by the technical owner on 2026-12-18 for all seven tasks ([TASK-029](../tasks/TASK-029-design-tokens-and-shared-primitives-visual-parity.md) to [TASK-035](../tasks/TASK-035-global-visual-check.md)).

### Feature stage advancement

| # | Option | Your choice |
|---|---|---|
| A | Advance all four features to `Building` now, since their gates are ready for `Building` (Recommended) | ✅ |
| B | Keep all four features in `Planning` | |
| C | Not decided yet | |

**Exact written answer:** "ترقية الميزات الأربع إلى Building (موصى به)"

**Outcome:** Option A chosen by the technical owner on 2026-12-18; [FEAT-001](../features/FEAT-001-foundation-access.md), [FEAT-002](../features/FEAT-002-asset-registry.md), [FEAT-003](../features/FEAT-003-geo-map.md), and [FEAT-004](../features/FEAT-004-dashboard.md) move from `Planning` to `Building`.

## Per-task Q1 mapping

Each task file's Q1 asked the same question with the same three options; the written answer selected option A for every task. Task status reflects the execution gate after the answer.

| Task | Q1 question in the task file | Chosen option | Status after the answer |
|---|---|---|---|
| [TASK-029](../tasks/TASK-029-design-tokens-and-shared-primitives-visual-parity.md) | Should [TASK-029](../tasks/TASK-029-design-tokens-and-shared-primitives-visual-parity.md) be executed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040)? | A — Proceed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040) | `Ready` (all listed dependencies Done) |
| [TASK-030](../tasks/TASK-030-app-shell-visual-parity.md) | Should [TASK-030](../tasks/TASK-030-app-shell-visual-parity.md) be executed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040)? | A — Proceed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040) | `Blocked` until [TASK-029](../tasks/TASK-029-design-tokens-and-shared-primitives-visual-parity.md) is `Done` |
| [TASK-031](../tasks/TASK-031-signin-and-not-authorized-visual-parity.md) | Should [TASK-031](../tasks/TASK-031-signin-and-not-authorized-visual-parity.md) be executed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040)? | A — Proceed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040) | `Blocked` until [TASK-029](../tasks/TASK-029-design-tokens-and-shared-primitives-visual-parity.md) and [TASK-030](../tasks/TASK-030-app-shell-visual-parity.md) are `Done` |
| [TASK-032](../tasks/TASK-032-accounts-visual-parity.md) | Should [TASK-032](../tasks/TASK-032-accounts-visual-parity.md) be executed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040)? | A — Proceed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040) | `Blocked` until [TASK-029](../tasks/TASK-029-design-tokens-and-shared-primitives-visual-parity.md) and [TASK-030](../tasks/TASK-030-app-shell-visual-parity.md) are `Done` |
| [TASK-033](../tasks/TASK-033-categories-visual-parity.md) | Should [TASK-033](../tasks/TASK-033-categories-visual-parity.md) be executed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040)? | A — Proceed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040) | `Blocked` until [TASK-029](../tasks/TASK-029-design-tokens-and-shared-primitives-visual-parity.md) and [TASK-030](../tasks/TASK-030-app-shell-visual-parity.md) are `Done` |
| [TASK-034](../tasks/TASK-034-map-foundation-visual-parity.md) | Should [TASK-034](../tasks/TASK-034-map-foundation-visual-parity.md) be executed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040)? | A — Proceed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040) | `Blocked` until [TASK-029](../tasks/TASK-029-design-tokens-and-shared-primitives-visual-parity.md) is `Done` |
| [TASK-035](../tasks/TASK-035-global-visual-check.md) | Should [TASK-035](../tasks/TASK-035-global-visual-check.md) be executed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040)? | A — Proceed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040) | `Blocked` until [TASK-029](../tasks/TASK-029-design-tokens-and-shared-primitives-visual-parity.md) to [TASK-034](../tasks/TASK-034-map-foundation-visual-parity.md) are `Done` |

## Recorded direction and limits

- All seven visual-parity task files record Q1 as approved with option A on 2026-12-18; their `Planning decisions` tables mark option A chosen and list no remaining open question.
- [TASK-029](../tasks/TASK-029-design-tokens-and-shared-primitives-visual-parity.md) is `Ready` because all its listed dependencies are `Done` and its execution gate is met. [TASK-030](../tasks/TASK-030-app-shell-visual-parity.md) to [TASK-035](../tasks/TASK-035-global-visual-check.md) stay `Blocked` until every remaining listed dependency is `Done`; this answer does not clear dependency gates or mark any dependency task `Done`.
- All four features move from `Planning` to `Building` on 2026-12-18 after their gates reported ready for `Building`. Feature progress is 12 of 16 tasks `Done` for [FEAT-001](../features/FEAT-001-foundation-access.md) (1 `Ready`, 3 `Blocked`), 9 of 10 for [FEAT-002](../features/FEAT-002-asset-registry.md) (1 `Blocked`), 2 of 3 for [FEAT-003](../features/FEAT-003-geo-map.md) (1 `Blocked`), and 2 of 2 for [FEAT-004](../features/FEAT-004-dashboard.md).
- [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md) remains `Ready`; [TASK-024](../tasks/TASK-024-local-trial-delivery-runbook.md) remains `Blocked` until [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md) is `Done`. No task status other than [TASK-029](../tasks/TASK-029-design-tokens-and-shared-primitives-visual-parity.md) changes because of this answer.
- The 2026-12-18 route A answer ([ANSWERS-2026-12-18-visual-parity.md](ANSWERS-2026-12-18-visual-parity.md)), [DS-040](../design-system/README.md#ds-040), the 2026-12-17 task answers, and all earlier stage approvals and decisions remain in force. No decided PRD, TDR, database, design-system, or architecture record is changed, and no spec change is made by these answers.
- Starting a task still requires the execution gate in [tasks/README.md](../tasks/README.md#6-execution-gate), the task being `Ready`, and claiming it; this answer record itself changes no application code and does not commit or push any work.
