# PRD-074: Interface consistency
- **Status:** Approved
- **Date:** 2026-12-28
- **Feature:** [FEAT-011](../features/FEAT-011-ui-consistency.md)
- **Sources:** [Owner answer](../open-questions/TQ-035-ui-polish.md)

## Context
Five annotated screenshots show unnecessary empty space and inconsistent scrolling.

## Options offered and your choice
A: apply the reviewed changes (selected). B: retain current presentation.

## Decision
Reuse the original thin scrollbar for internal scroll areas. Align sidebar toggle with its navigation caption. Remove the empty collapsed conversation rail and restore from the thread header. Match the account trigger to the language button, with role in the menu. Place quick access immediately after KPIs. Separate each chart from its table by 16px and a rule. Use one map details surface with a divided header and naturally sized map filter dates.
## Consequences
Preserve routes, permissions and saved preferences.

## Acceptance criteria
- **Given** the shell, dashboard, map and assistant, **When** viewed in either language, **Then** the approved layout and scrollbar rules apply without losing compact navigation.
