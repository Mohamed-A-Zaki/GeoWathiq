# TASK-118: Show the signed-in account at /account

- **Status:** Blocked
- **Date:** 2026-12-27
- **Feature:** [FEAT-007](../features/FEAT-007-app-shell-and-account-menu.md)
- **Kind:** Build
- **Depends on:** None
- **Blocked by:** Written technical owner approval of the [engineering package](../engineering-plan/EPIC-002.md)
- **Sources:** [PRD-064](../prds/PRD-064-read-only-my-account-page.md), [DS-057](../design-system/README.md#ds-057), [ARCH-082](../ARCHITECTURE.md#arch-082), [ARCH-091](../ARCHITECTURE.md#arch-091), [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md), [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md), [PRD-073](../prds/PRD-073-supported-browsers.md)
- **Touches:** frontend/src/features/auth, frontend/src/styles/theme.css
- **Thread:** None

## What
Show the signed-in account at /account.

**Out of scope:** changes outside this slice, including new permissions, persistence contracts or visual identity.

## Why
Reuse useMe and GET /api/v1/auth/me through the auth route manifest for the new MyAccountPage. See [PRD-064](../prds/PRD-064-read-only-my-account-page.md) and the placement rules in Sources.

## How
Blocked: to be planned once the blockers below clear. See the [feature design](../engineering-plan/TECH-SPEC-FEAT-007.md) for the approved constraints.

## Acceptance criteria
- **Given** either role, **When** visiting /account, **Then** only full name, username, role and status appear.
- **Given** a Viewer, **When** inspecting actions, **Then** no edit or password controls exist.
- **Given** an anonymous session, **When** requesting the route, **Then** the authentication guard prevents disclosure.
- **Given** the affected production workspace, **When** verifying this change, **Then** yarn build, type checks, ESLint and configured Prettier pass. Record commands, results and manual observations in the Implementation record per [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md) and the [review checklist](../engineering-plan/EPIC-002.md).

## Blockers
Written technical owner approval of the [engineering package](../engineering-plan/EPIC-002.md).

## Open questions
None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered. The proposed execution sequence awaits package approval.

## Spec changes
None.
