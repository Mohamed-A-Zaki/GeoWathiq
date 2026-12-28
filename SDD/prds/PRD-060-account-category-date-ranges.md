# PRD-060: Independent creation and update ranges

- **Status:** Approved
- **Date:** 2026-12-27
- **Feature:** [FEAT-006](../features/FEAT-006-account-category-search.md)
- **Related:** [PRD-036](PRD-036-registry-list-pagination-and-sorting.md), [PRD-042](PRD-042-date-display-and-timezone.md)
- **Sources:** [Business owner answer BQ-042](../open-questions/ANSWERS-2026-12-27-account-category-search.md)

## Context

Creation and later maintenance answer different questions on both lists.

## Options offered and your choice

A. Separate creation and last-update date ranges (recommended). B. Creation only. C. Not decided yet.

**Outcome:** Approved. The business owner chose A in project chat on 2026-12-27.

## Decision

Offer creation and last-update date ranges independently for both accounts and categories. Use the existing Riyadh calendar for date interpretation.

## Consequences

A record created long ago can still be found by its recent update date.

## Acceptance criteria

- Given an account created in March and updated in May, when filtering only for May updates, then it appears.
- Given a category created in March and updated in May, when filtering only for May creation, then it is excluded.
- Given either list, when one range is cleared, then the other range retains its values.
