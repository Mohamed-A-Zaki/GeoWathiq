# PRD-059: Account and category text search

- **Status:** Approved
- **Date:** 2026-12-27
- **Feature:** [FEAT-006](../features/FEAT-006-account-category-search.md)
- **Related:** [PRD-036](PRD-036-registry-list-pagination-and-sorting.md), [PRD-022](PRD-022-asset-search-and-filtering.md)
- **Sources:** [Business owner answer BQ-041](../open-questions/ANSWERS-2026-12-27-account-category-search.md)

## Context

Administrators need to find a record without knowing its page or which language is active.

## Options offered and your choice

A. One partial search box per list (recommended). B. Separate field inputs. C. Not decided yet.

**Outcome:** Approved. The business owner chose A in project chat on 2026-12-27.

## Decision

Match any part of name or username for accounts. Match any part of Arabic name, English name or description for categories. Both names remain searchable in either interface language.

## Consequences

A missing description does not exclude a category that matches by name. Access permissions stay unchanged.

## Acceptance criteria

- Given a username of field.team, when the administrator searches for eld.te, then the account is included even if its display name differs.
- Given an account whose name contains the query but whose username does not, when searching, then it is included.
- Given the Arabic interface and a category without a description, when a fragment of its English name matches, then the category is included. Repeat with the English interface and Arabic name.
- Given a term present only in one category description, when searching for it, then only that category matches.
