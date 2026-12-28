# TASK-120: Expose compact filter controls on the asset list

- **Status:** Done
- **Date:** 2026-12-27
- **Feature:** [FEAT-008](../features/FEAT-008-content-first-list-and-map-layouts.md)
- **Kind:** Build
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [PRD-066](../prds/PRD-066-compact-list-filter-access.md), [TDR-046](../tdrs/TDR-046-reuse-existing-list-query-contracts-for-compact-filter-panels.md), [DS-058](../design-system/README.md#ds-058), [DS-059](../design-system/README.md#ds-059), [ARCH-085](../ARCHITECTURE.md#arch-085), [ARCH-091](../ARCHITECTURE.md#arch-091), [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md), [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md), [PRD-073](../prds/PRD-073-supported-browsers.md)
- **Touches:** frontend/src/shared/components/filters, frontend/src/features/assets, frontend/src/styles/theme.css
- **Thread:** None
- **Issue:** [#234](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/234)

## What
Expose compact filter controls on the asset list.

**Out of scope:** changes outside this slice, including new permissions, persistence contracts or visual identity.

## Why
New shared toolbar, chips and panel keep asset criteria in the URL. See [PRD-066](../prds/PRD-066-compact-list-filter-access.md) and the placement rules in Sources.

## How
Reuse asset URL handlers and debounced search. Add a shared responsive toolbar with removable chips and isolated draft controls. Validate dates before Apply, discard drafts on dismissal and reset all criteria together. Preserve map behavior. See the [feature design](../engineering-plan/TECH-SPEC-FEAT-008.md) for the approved constraints.

## Acceptance criteria
- **Given** search and one filter, **When** applying, **Then** count is two with one removable chip and reload restores both.
- **Given** 640px or less, **When** opening Filters, **Then** a sheet replaces the desktop 360px popover with reachable Apply and Reset.
- **Given** a changed draft, **When** dismissing, **Then** results and URL stay intact and focus returns.
- **Given** active criteria, **When** clearing all, **Then** no count or chips remain.
- **Given** the affected production workspace, **When** verifying this change, **Then** yarn build, type checks, ESLint and configured Prettier pass. Record commands, results and manual observations in the Implementation record per [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md) and the [review checklist](../engineering-plan/EPIC-002.md).

## Blockers
None.

## Open questions
None.

## Planning decisions
[TQ-028](../open-questions/TQ-028-feature-008-verification.md) defers manual verification to integrated feature review.
Fully determined by the Approved specs listed in Sources; no options were offered. The [engineering package](../engineering-plan/EPIC-002.md) was approved on 2026-12-27.

## Spec changes
None.

## Implementation record
2026-12-27
Added a shared list toolbar and enabled compact mode on the asset list only. Search remains debounced. Draft category, status and dates commit through the existing URL handler. Chips remove individual fields. Reset also clears search.

- Frontend: yarn prettier --check src/shared/components/filters/*.tsx src/features/assets/pages/assets-page.tsx, yarn typecheck, yarn lint and yarn build passed after fixing an assignment flagged by ESLint. Vite warned about large chunks.
- Manual verification pending: counts, reload, removal, dismissal, focus return, date validation, clear all and the 640px boundary in both languages and roles. Browser compatibility and performance have not been observed.

Integrated review reopened this task after desktop Filters failed in the shared Radix portal on Accounts. Correct the shared panel and review all list entry points.

Separated the mobile backdrop portal so desktop Popover receives one child. Rechecked all three list panels manually in Arabic. Frontend yarn prettier --check, yarn typecheck, yarn lint and yarn build passed again.
