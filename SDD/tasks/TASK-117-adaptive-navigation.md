# TASK-117: Make shell navigation collapsible and keyboard accessible

- **Status:** Done
- **Date:** 2026-12-27
- **Feature:** [FEAT-007](../features/FEAT-007-app-shell-and-account-menu.md)
- **Kind:** Build
- **Depends on:** [TASK-116](TASK-116-collapse-preferences.md)
- **Blocked by:** None
- **Sources:** [PRD-062](../prds/PRD-062-collapsible-sidebar-and-compact-drawer.md), [DS-056](../design-system/README.md#ds-056), [ARCH-084](../ARCHITECTURE.md#arch-084), [TDR-049](../tdrs/TDR-049-store-collapse-preferences-in-browser-localstorage.md), [ARCH-091](../ARCHITECTURE.md#arch-091), [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md), [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md), [PRD-073](../prds/PRD-073-supported-browsers.md)
- **Touches:** frontend/src/app/layouts, frontend/src/styles/theme.css, frontend/src/shared
- **Thread:** None
- **Issue:** [#231](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/231)

## What
Make shell navigation collapsible and keyboard accessible.

**Out of scope:** changes outside this slice, including new permissions, persistence contracts or visual identity.

## Why
Adjust AppShellNavigation so a narrow viewport keeps the full content area. See [PRD-062](../prds/PRD-062-collapsible-sidebar-and-compact-drawer.md) and the placement rules in Sources.

## How
1. Connect desktop navigation to the sidebar preference above 980px and style the expanded and rail widths using theme variables.
2. Use a separate initially closed compact drawer with keyboard dismissal, focus return and localized accessible names. Verify both directions, roles and breakpoint transitions. See the [feature design](../engineering-plan/TECH-SPEC-FEAT-007.md) for the approved constraints.

## Acceptance criteria
- **Given** a 981px viewport, **When** collapsing, **Then** the 228px sidebar becomes a 64px rail with localized labels, tooltips and active cues.
- **Given** 980px width, **When** opening navigation, **Then** a temporary drawer replaces the rail.
- **Given** a saved desktop choice, **When** dismissing with Escape, **Then** focus returns to the opener and desktop state survives.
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
| frontend/src/app/layouts/AppShell.tsx | Updated | Choose navigation variant |
| frontend/src/app/layouts/AppShellNavigation.tsx | Created | Role-filtered desktop and compact navigation |
| frontend/src/app/layouts/useCompactNavigation.ts | Created | Subscribe to width changes |
| frontend/src/shared/i18n/locales/{ar,en}/shell.json | Updated | Localized toggle labels |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | 981px sidebar and rail | Inspect widths, active cues and tooltips | Pass in T3 preview |
| 2 | 980px temporary drawer | Inspect opening, dismissal and navigation | Pass in T3 preview |
| 3 | Focus and saved choice | Check Escape, reload and breakpoint transition | Pass in T3 preview |
| 4 | Production checks | yarn typecheck, yarn build, yarn lint, yarn format:check in frontend | Pass |

Commands run: All four frontend commands passed. SDD linkify, index and check run from root.

Manual/runtime observations: Reviewed the inclusive 980px media query, existing 228px and 64px theme variables, role filtering and isolated Sheet state. Corrected Arabic encoding and separated the hook after an initial Fast Refresh lint error. Manual T3 preview on 2026-12-27: At 981px the sidebar measured 228px then 64px after collapse. The rail survived reload and a compact round trip. Arabic Accounts tooltip appeared on hover. At 980px the closed drawer replaced the rail. Viewer had four links, admin six. Escape and Dashboard selection returned focus to the opener. At 981px the initial rail showed identical fills. After switching to aria-current styling, only Dashboard was highlighted in the RTL rail. All four frontend commands passed again.

### Deviations
None to product behavior.

### Follow-ups
Review both roles in Arabic and English on current Chrome, Edge, Firefox and Safari, including keyboard behavior and page load within three seconds.
