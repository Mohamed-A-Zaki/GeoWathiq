# TASK-116: Remember independent desktop collapse choices

- **Status:** Blocked
- **Date:** 2026-12-27
- **Feature:** [FEAT-007](../features/FEAT-007-app-shell-and-account-menu.md)
- **Kind:** Build
- **Depends on:** None
- **Blocked by:** Written technical owner approval of the [engineering package](../engineering-plan/EPIC-002.md)
- **Sources:** [PRD-062](../prds/PRD-062-collapsible-sidebar-and-compact-drawer.md), [PRD-069](../prds/PRD-069-assistant-collapsible-list-and-wider-thread.md), [TDR-049](../tdrs/TDR-049-store-collapse-preferences-in-browser-localstorage.md), [ARCH-083](../ARCHITECTURE.md#arch-083), [DS-056](../design-system/README.md#ds-056), [DS-066](../design-system/README.md#ds-066), [ARCH-091](../ARCHITECTURE.md#arch-091), [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md), [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md), [PRD-073](../prds/PRD-073-supported-browsers.md)
- **Touches:** frontend/src/shared/lib/ui-preferences.ts, frontend/src/shared/stores/ui-preferences.store.ts
- **Thread:** None

## What
Remember independent desktop collapse choices.

**Out of scope:** changes outside this slice, including new permissions, persistence contracts or visual identity.

## Why
New shared Zustand state isolates the two browser preferences from account data. See [PRD-062](../prds/PRD-062-collapsible-sidebar-and-compact-drawer.md) and the placement rules in Sources.

## How
Blocked: to be planned once the blockers below clear. See the [feature design](../engineering-plan/TECH-SPEC-FEAT-007.md) for the approved constraints.

## Acceptance criteria
- **Given** a desktop choice, **When** reloading, **Then** only its corresponding preference is restored.
- **Given** missing or invalid storage, **When** opening a fresh view, **Then** both missing choices default to expanded.
- **Given** storage denied, **When** toggling, **Then** the session remains usable without server writes.
- **Given** the affected production workspace, **When** verifying this change, **Then** yarn build, type checks, ESLint and configured Prettier pass. Record commands, results and manual observations in the Implementation record per [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md) and the [review checklist](../engineering-plan/EPIC-002.md).

## Blockers
Written technical owner approval of the [engineering package](../engineering-plan/EPIC-002.md).

## Open questions
None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered. The proposed execution sequence awaits package approval.

## Spec changes
None.
