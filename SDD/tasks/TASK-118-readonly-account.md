# TASK-118: Show the signed-in account at /account

- **Status:** Done
- **Date:** 2026-12-27
- **Feature:** [FEAT-007](../features/FEAT-007-app-shell-and-account-menu.md)
- **Kind:** Build
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [PRD-064](../prds/PRD-064-read-only-my-account-page.md), [DS-057](../design-system/README.md#ds-057), [ARCH-082](../ARCHITECTURE.md#arch-082), [ARCH-091](../ARCHITECTURE.md#arch-091), [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md), [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md), [PRD-073](../prds/PRD-073-supported-browsers.md)
- **Touches:** frontend/src/features/auth, frontend/src/styles/theme.css, frontend/src/shared/i18n/locales
- **Thread:** None
- **Issue:** [#232](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/232)

## What
Show the signed-in account at /account.

**Out of scope:** changes outside this slice, including new permissions, persistence contracts or visual identity.

## Why
Reuse useMe and GET /api/v1/auth/me through the auth route manifest for the new MyAccountPage. See [PRD-064](../prds/PRD-064-read-only-my-account-page.md) and the placement rules in Sources.

## How
1. Reuse the protected route and session store to present localized full name, username, role and status at /account.
2. Reuse theme styles and verify both roles, anonymous redirect, read-only controls and both text directions. See the [feature design](../engineering-plan/TECH-SPEC-FEAT-007.md) for the approved constraints.

## Acceptance criteria
- **Given** either role, **When** visiting /account, **Then** only full name, username, role and status appear.
- **Given** a Viewer, **When** inspecting actions, **Then** no edit or password controls exist.
- **Given** an anonymous session, **When** requesting the route, **Then** the authentication guard prevents disclosure.
- **Given** the affected production workspace, **When** verifying this change, **Then** yarn build, type checks, ESLint and configured Prettier pass. Record commands, results and manual observations in the Implementation record per [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md) and the [review checklist](../engineering-plan/EPIC-002.md).

## Blockers
None.

## Open questions
None.

## Planning decisions
[TQ-026](../open-questions/TQ-026-browser-review-timing.md) approved feature-level browser review.
Fully determined by the Approved specs listed in Sources; no options were offered. The technical owner approved the [task plan](../engineering-plan/EPIC-002.md) on 2026-12-27.

## Spec changes
None.

## Implementation record

- **Started:** 2026-12-27
- **Finished:** 2026-12-27
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/features/auth/routes.tsx | Created | Protected route manifest |
| frontend/src/features/auth/pages/MyAccountPage.tsx | Created | Session-backed read-only details |
| frontend/src/shared/i18n/locales/{ar,en}/shell.json | Updated | Account page title |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Both roles see four fields | Inspect authenticated page | Pass in T3 preview |
| 2 | Viewer cannot edit | Inspect actions | Pass in T3 preview |
| 3 | Anonymous redirect | Open /account signed out | Pass in T3 preview |
| 4 | Production checks | yarn typecheck, yarn build, yarn lint, yarn format:check in frontend | Pass |

Commands run: All four frontend commands passed. SDD linkify, index and check run from root.

Manual/runtime observations: Reviewed the route manifest collector and RequireAuth redirect. The page reads the session populated by useMe and renders name, username, role and status only. Manual T3 preview on 2026-12-27: Signed-out /account redirected to /login after a 401. Viewer and System Admin in Arabic and English saw only full name, username, role and Active status, with no edit or password controls. Admin navigation to rendered details took approximately 0.4 seconds including snapshot overhead.

### Deviations
Added the missing localized account title in the shared shell dictionaries outside the initial Touches list. No behavior change beyond the planned page.

### Follow-ups
Review both roles in Arabic and English on current Chrome, Edge, Firefox and Safari, including keyboard behavior and page load within three seconds.
