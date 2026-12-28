# TASK-116: Remember independent desktop collapse choices

- **Status:** Done
- **Date:** 2026-12-27
- **Feature:** [FEAT-007](../features/FEAT-007-app-shell-and-account-menu.md)
- **Kind:** Build
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [PRD-062](../prds/PRD-062-collapsible-sidebar-and-compact-drawer.md), [PRD-069](../prds/PRD-069-assistant-collapsible-list-and-wider-thread.md), [TDR-049](../tdrs/TDR-049-store-collapse-preferences-in-browser-localstorage.md), [ARCH-083](../ARCHITECTURE.md#arch-083), [DS-056](../design-system/README.md#ds-056), [DS-066](../design-system/README.md#ds-066), [ARCH-091](../ARCHITECTURE.md#arch-091), [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md), [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md), [PRD-073](../prds/PRD-073-supported-browsers.md)
- **Touches:** frontend/src/shared/lib/ui-preferences.ts, frontend/src/shared/stores/ui-preferences.store.ts
- **Thread:** None
- **Issue:** [#230](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/230)

## What
Remember independent desktop collapse choices.

**Out of scope:** changes outside this slice, including new permissions, persistence contracts or visual identity.

## Why
New shared Zustand state isolates the two browser preferences from account data. See [PRD-062](../prds/PRD-062-collapsible-sidebar-and-compact-drawer.md) and the placement rules in Sources.

## How
1. Create a typed helper for the two desktop keys. Read only literal true as collapsed and catch storage errors independently.
2. Initialize the shared Zustand store synchronously and persist only the explicitly toggled preference. Keep compact controls outside this store. See the [feature design](../engineering-plan/TECH-SPEC-FEAT-007.md) for the approved constraints.

## Acceptance criteria
- **Given** a desktop choice, **When** reloading, **Then** only its corresponding preference is restored.
- **Given** missing or invalid storage, **When** opening a fresh view, **Then** both missing choices default to expanded.
- **Given** storage denied, **When** toggling, **Then** the session remains usable without server writes.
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
| frontend/src/shared/lib/ui-preferences.ts | Created | Safe literal boolean storage |
| frontend/src/shared/stores/ui-preferences.store.ts | Created | Independent desktop choices |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Restore independent choices | Manually toggled sidebar and reloaded the module. Sidebar true, assistant false. | Pass |
| 2 | Expanded defaults | Empty storage yielded two false values. Invalid assistant value remained false on reload. | Pass |
| 3 | Storage unavailable | Without window, toggled assistant to true while sidebar stayed false. Inspected both modules for network writes and found none. | Pass |
| 4 | Production checks | All four frontend commands exited 0. | Pass |

Commands run in frontend: yarn typecheck, yarn build, yarn lint, yarn format:check. SDD linkify, index and check passed.

Manual/runtime observations: Used the Node 26 interactive console with isolated Web Storage and Vite module loading. Vite without project config warned about unrelated application aliases during dependency discovery. Both preference modules loaded. No rendered consumer, page load or search behavior changes in this slice. Browser and layout observations belong to consumer integration.

### Deviations
None.

### Follow-ups
Verify desktop reload and compact independence in the consuming views.
