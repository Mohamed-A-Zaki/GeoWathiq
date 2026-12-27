# TASK-119: Unify account actions in TopbarUserMenu

- **Status:** Blocked
- **Date:** 2026-12-27
- **Feature:** [FEAT-007](../features/FEAT-007-app-shell-and-account-menu.md)
- **Kind:** Build
- **Depends on:** [TASK-118](TASK-118-readonly-account.md)
- **Blocked by:** Written technical owner approval of the [engineering package](../engineering-plan/EPIC-002.md) and completion of [TASK-118](TASK-118-readonly-account.md)
- **Sources:** [PRD-063](../prds/PRD-063-topbar-user-menu.md), [DS-057](../design-system/README.md#ds-057), [ARCH-084](../ARCHITECTURE.md#arch-084), [ARCH-091](../ARCHITECTURE.md#arch-091), [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md), [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md), [PRD-073](../prds/PRD-073-supported-browsers.md)
- **Touches:** frontend/src/app/layouts, frontend/src/styles/theme.css
- **Thread:** None

## What
Unify account actions in TopbarUserMenu.

**Out of scope:** changes outside this slice, including new permissions, persistence contracts or visual identity.

## Why
Adjust the topbar so identity and sign-out remain reachable at every width. See [PRD-063](../prds/PRD-063-topbar-user-menu.md) and the placement rules in Sources.

## How
Blocked: to be planned once the blockers below clear. See the [feature design](../engineering-plan/TECH-SPEC-FEAT-007.md) for the approved constraints.

## Acceptance criteria
- **Given** either role, **When** opening the menu, **Then** full name, username, role, My account and sign-out appear.
- **Given** compact width, **When** activating My account, **Then** the menu closes and /account opens.
- **Given** an open menu, **When** pressing Escape or clicking outside, **Then** focus returns to the trigger without signing out.
- **Given** an authenticated user, **When** selecting sign-out, **Then** the existing sign-out flow runs.
- **Given** the affected production workspace, **When** verifying this change, **Then** yarn build, type checks, ESLint and configured Prettier pass. Record commands, results and manual observations in the Implementation record per [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md) and the [review checklist](../engineering-plan/EPIC-002.md).

## Blockers
Written technical owner approval of the [engineering package](../engineering-plan/EPIC-002.md) and completion of [TASK-118](TASK-118-readonly-account.md).

## Open questions
None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered. The proposed execution sequence awaits package approval.

## Spec changes
None.
