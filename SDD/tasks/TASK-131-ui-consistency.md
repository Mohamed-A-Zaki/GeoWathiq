# TASK-131: Align navigation, scrolling, dashboard and map surfaces
- **Status:** In progress
- **Date:** 2026-12-28
- **Feature:** [FEAT-011](../features/FEAT-011-ui-consistency.md)
- **Kind:** Fix
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [PRD-074](../prds/PRD-074-ui-consistency.md), [DS-068](../design-system/README.md#ds-068), [TQ-035](../open-questions/TQ-035-ui-polish.md), [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md), [ARCH-077](../ARCHITECTURE.md#arch-077)
- **Touches:** frontend/src/app/layouts, frontend/src/features/assistant, frontend/src/features/dashboard, frontend/src/features/map, frontend/src/styles/globals.css
- **Thread:** None
- **Issue:** [#246](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/246)

## What
Reuse the original thin scrollbar for internal scroll areas. Align sidebar toggle with its navigation caption. Remove the empty collapsed conversation rail and restore from the thread header. Match the account trigger to the language button, with role in the menu. Place quick access immediately after KPIs. Separate each chart from its table by 16px and a rule. Use one map details surface with a divided header and naturally sized map filter dates.

## Why
Remove wasted space and inconsistent nested surfaces shown in the five screenshots.

## How
Reuse controls, preferences and tokens. Adjust placement and scoped styles only.

## Acceptance criteria
- **Given** desktop and compact views, **When** toggling navigation and chats, **Then** no blank rail remains and focus is restored.
- **Given** dashboard and map views, **When** inspecting either language, **Then** all approved placements, gaps, trigger heights and scroll treatments match the design decision.
- **Given** frontend changes, **When** verifying, **Then** build, types, lint and format pass. Record manual coverage.

## Blockers
None

## Open questions
None

## Planning decisions
Approved in the linked decision.

## Spec changes
Presentation only.

## Implementation record
2026-12-28 - Merged the desktop navigation caption and toggle. Removed the collapsed conversation rail and put its focus target in the thread header. Matched the account and language triggers at 34px, keeping role in the dropdown. Placed quick access below KPIs, retained access during errors and added a 16px gap and divider above both exact tables. Reused the original scrollbar tokens for nested areas. Removed nested map details borders and rounding, divided the header and reset the date field flex basis in the vertical panel.

Frontend Prettier --check on all ten changed files, yarn typecheck, yarn lint and yarn build passed. Vite reported the existing large chunk warning. Git diff --check passed. Inspected source order and responsive classes. Manual browser verification of visual spacing, focus, both directions, scrolling and performance remains pending.
