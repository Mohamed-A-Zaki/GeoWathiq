# EPIC-002 engineering review - baseline/v3

2026-12-27 - Approved - The technical owner answered **"confirm"** in the [FEAT-007](../features/FEAT-007-app-shell-and-account-menu.md) T3 Code chat on 2026-12-27 in direct response to the outstanding approval for [EPIC-002](../epics/EPIC-002-ui-ux-enhancement.md) Engineering Planning & Technical Specifications including the [task plan](../tasks/README.md). The [visual review](../product-design/README.md) is approved. The [technology answers](../open-questions/ANSWERS-2026-12-27-epic-002-engineering-tdrs.md) and [architecture answers](../open-questions/ANSWERS-2026-12-27-epic-002-architecture.md) cover individual decisions only. Earlier baseline approvals do not release this package.

## Scope and proposed order

[PRD-071](../prds/PRD-071-first-release-scope-after-ui-ux-enhancement.md) bounds the release. Each row links to the feature impact, placement and manual acceptance criteria. Counts measure scope only. No owner effort or delivery dates were supplied.

| Feature | Sequence | Tasks |
|---|---|---|
| [FEAT-007 - Shell and account](TECH-SPEC-FEAT-007.md) | [TASK-116](../tasks/TASK-116-collapse-preferences.md) -> [TASK-117](../tasks/TASK-117-adaptive-navigation.md) -> [TASK-118](../tasks/TASK-118-readonly-account.md) -> [TASK-119](../tasks/TASK-119-topbar-account-menu.md) | 4 |
| [FEAT-008 - Lists and map](TECH-SPEC-FEAT-008.md) | [TASK-120](../tasks/TASK-120-asset-filter-panel.md) -> [TASK-121](../tasks/TASK-121-account-filter-panel.md) -> [TASK-122](../tasks/TASK-122-category-filter-panel.md) -> [TASK-123](../tasks/TASK-123-map-filter-overlay.md) -> [TASK-124](../tasks/TASK-124-map-selection-details.md) | 5 |
| [FEAT-009 - Dashboard](TECH-SPEC-FEAT-009.md) | [TASK-125](../tasks/TASK-125-filtered-summary.md) -> [TASK-126](../tasks/TASK-126-dashboard-breakdowns.md) -> [TASK-127](../tasks/TASK-127-dashboard-filter-bar.md) | 3 |
| [FEAT-010 - Assistant](TECH-SPEC-FEAT-010.md) | [TASK-128](../tasks/TASK-128-assistant-list-rail.md) -> [TASK-129](../tasks/TASK-129-safe-reply-rendering.md) -> [TASK-130](../tasks/TASK-130-copy-completed-reply.md) | 3 |

Use one task at a time. Shared theme and localization edits can overlap. Recheck dependencies before scheduling, including [FEAT-005](../features/FEAT-005-ai-assistant.md) before [FEAT-010](../features/FEAT-010-assistant-workspace-and-structured-replies.md). No new business or technical choice was identified. Record the owner, date, channel and exact stage answer before releasing any work. Complete each blocked task's How and check readiness separately.

## Integration and delivery

- [ARCH-091](../ARCHITECTURE.md#arch-091) applies to every UI slice. Reuse semantic variables in frontend/src/styles/theme.css and existing localized controls. No palette, permission, status, schema, index, migration or new endpoint changes.
- Preserve list contracts and map deep links. Deliver optional summary parameters before the dashboard client uses them. On rollback withdraw the filtered client first so an older server cannot silently return unfiltered totals. Existing unfiltered clients remain compatible.
- Keep both preferences browser-local and optional. Reject unsafe reply markup even if agent formatting guidance fails. Review dependency and lockfile changes with the renderer. Restore the previous renderer and guidance together if required.

## Review checklist

For each applicable slice follow [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md) and [ARCH-077](../ARCHITECTURE.md#arch-077) through [ARCH-081](../ARCHITECTURE.md#arch-081). Record production build, type checks, ESLint, configured Prettier and manual outcomes in the task Implementation record. Inspect Arabic RTL and English LTR, keyboard focus, accessible names, both roles and adjacent widths around the specified breakpoints. Observe current stable Chrome, Edge, Firefox and Safari under [PRD-073](../prds/PRD-073-supported-browsers.md). Under [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md) record page load within 3 seconds and search/filter response within 2 seconds where affected, including filtered and unfiltered dashboard observations on 10,000 seeded assets. Missing required checks block Done.

Track actuals in [measurement](MEASUREMENT.md). No implementation, release or external issue changes form part of this planning pass.

## Browser verification gate

[TQ-026](../open-questions/TQ-026-browser-review-timing.md) permits documented T3 functional checks per task for [FEAT-007](../features/FEAT-007-app-shell-and-account-menu.md). [TQ-027](../open-questions/TQ-027-feature-closure.md) accepts closure on the existing observations. Four-browser verification was waived for this feature only.
