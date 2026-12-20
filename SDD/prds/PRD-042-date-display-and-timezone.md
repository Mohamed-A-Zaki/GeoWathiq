# PRD-042: Date display and timezone

- **Status:** Approved
- **Date:** 2026-12-15
- **Updated:** 2026-12-16 (BQ-031 answer recorded)
- **Baseline:** v2 (current decision; the archived v1 record is historical)
- **Feature:** None (project-wide)
- **Related:** [PRD-004](PRD-004-arabic-first-language-and-switching.md), [PRD-022](PRD-022-asset-search-and-filtering.md), [PRD-023](PRD-023-asset-registration-date.md), [PRD-036](PRD-036-registry-list-pagination-and-sorting.md)

## Context
The application shows and filters dates, including the asset registration date. The business owner confirmed in the 2026-12-16 answers that dates use the Gregorian calendar in DD/MM/YYYY format and that the Riyadh timezone is used when displaying and filtering dates (BQ-031).

## Options offered and your choice
**Question (BQ-031):** Should dates be shown in the Gregorian or Hijri calendar?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Gregorian | ✅ | ✅ |
| B | Hijri | | |
| C | Both | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-16, with DD/MM/YYYY format and the Riyadh timezone (see [ANSWERS-2026-12-16.md](../open-questions/ANSWERS-2026-12-16.md)).

## Decision
- All dates and timestamps displayed by the application use the **Gregorian calendar**.
- Dates are displayed in the format **DD/MM/YYYY** (day, month, year).
- Dates are displayed and date filters are interpreted in the **Riyadh timezone (UTC+3)**.
- The asset registration date follows this rule and remains automatic and not editable (see [PRD-023](PRD-023-asset-registration-date.md)).
- The registration-date filter includes both boundary dates and accepts one boundary alone (see [PRD-022](PRD-022-asset-search-and-filtering.md)).
- How datetimes are stored and converted internally is an Engineering Planning decision; the displayed and filtered values follow this rule.

## Consequences
- Every date screen, list, detail view, filter, and message uses the Gregorian DD/MM/YYYY format.
- A timestamp recorded in another timezone is shown in Riyadh time.
- A date-range filter boundary is interpreted as a Riyadh calendar day, inclusive of both ends.
- No Hijri calendar view is required in the current scope.
- Interface language does not change the calendar rule.

## Acceptance criteria
- **Given** a saved asset registered on 5 March 2026, **When** its details are viewed, **Then** the date is shown as 05/03/2026.
- **Given** a list with dates, **When** the list is displayed, **Then** every date uses the DD/MM/YYYY Gregorian format.
- **Given** a timestamp recorded outside the Riyadh timezone, **When** it is displayed, **Then** it is converted to the Riyadh timezone (UTC+3).
- **Given** a registration-date filter with a start and end date, **When** the filter runs, **Then** both boundary dates are included as Riyadh days.
- **Given** an Arabic interface, **When** a date is displayed, **Then** it still uses the Gregorian calendar and DD/MM/YYYY format.
- **Given** any date field in the application, **When** a Hijri calendar is considered, **Then** no Hijri view is offered in the current scope.
