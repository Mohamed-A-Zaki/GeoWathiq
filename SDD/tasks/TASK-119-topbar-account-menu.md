# TASK-119: Unify account actions in TopbarUserMenu

- **Status:** Done
- **Date:** 2026-12-27
- **Feature:** [FEAT-007](../features/FEAT-007-app-shell-and-account-menu.md)
- **Kind:** Build
- **Depends on:** [TASK-118](TASK-118-readonly-account.md)
- **Blocked by:** None
- **Sources:** [PRD-063](../prds/PRD-063-topbar-user-menu.md), [DS-057](../design-system/README.md#ds-057), [ARCH-084](../ARCHITECTURE.md#arch-084), [ARCH-091](../ARCHITECTURE.md#arch-091), [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md), [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md), [PRD-073](../prds/PRD-073-supported-browsers.md)
- **Touches:** frontend/src/app/layouts, frontend/src/styles/theme.css
- **Thread:** None
- **Issue:** [#233](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/233)

## What
Unify account actions in TopbarUserMenu.

**Out of scope:** changes outside this slice, including new permissions, persistence contracts or visual identity.

## Why
Adjust the topbar so identity and sign-out remain reachable at every width. See [PRD-063](../prds/PRD-063-topbar-user-menu.md) and the placement rules in Sources.

## How
1. Replace the chip and logout button with one localized DropdownMenu trigger showing initials and responsive identity.
2. Include full name, username, role, protected account link and existing sign-out action. Verify keyboard and outside dismissal, focus return, compact navigation and both roles. See the [feature design](../engineering-plan/TECH-SPEC-FEAT-007.md) for the approved constraints.

## Acceptance criteria
- **Given** either role, **When** opening the menu, **Then** full name, username, role, My account and sign-out appear.
- **Given** compact width, **When** activating My account, **Then** the menu closes and /account opens.
- **Given** an open menu, **When** pressing Escape or clicking outside, **Then** focus returns to the trigger without signing out.
- **Given** an authenticated user, **When** selecting sign-out, **Then** the existing sign-out flow runs.
- **Given** the affected production workspace, **When** verifying this change, **Then** yarn build, type checks, ESLint and configured Prettier pass. Record commands, results and manual observations in the Implementation record per [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md) and the [review checklist](../engineering-plan/EPIC-002.md).

## Blockers
None.

## Open questions
None.

## Planning decisions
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
| frontend/src/app/layouts/AppShell.tsx | Updated | Replace chip and separate logout |
| frontend/src/app/layouts/TopbarUserMenu.tsx | Created | Shared localized account dropdown |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Both roles | Arabic Viewer and English System Admin menus showed full name, username, role and both actions | Pass |
| 2 | Compact account link | At 390px ArrowDown and Enter opened /account and closed the menu | Pass |
| 3 | Dismissal | Escape and outside click each restored trigger focus without ending the session | Pass |
| 4 | Sign out | End and Enter returned to /login | Pass |
| 5 | Frontend checks | yarn typecheck, yarn build, yarn lint, yarn format:check exited 0 | Pass |

Commands run: frontend commands above and SDD linkify, index, check.

Manual/runtime observations: T3 preview at 390px RTL and 1280px LTR. Desktop pointer selection also opened the account page and restored trigger focus. Both demo sessions signed out. Restored Arabic and expanded sidebar.

### Deviations
None.

### Follow-ups
Keep feature closure pending the four-browser review per [TQ-026](../open-questions/TQ-026-browser-review-timing.md).
