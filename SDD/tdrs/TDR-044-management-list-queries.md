# TDR-044: Management list query contract

- **Status:** Approved
- **Date:** 2026-12-27
- **Related:** [PRD-059](../prds/PRD-059-account-category-text-search.md), [PRD-060](../prds/PRD-060-account-category-date-ranges.md), [PRD-061](../prds/PRD-061-category-count-description-filters.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [PRD-042](../prds/PRD-042-date-display-and-timezone.md), [TDR-012](../tdrs/TDR-012-rest-api-openapi.md)

## Context

Filtering only the ten returned records loses matching rows. The category list currently retrieves counts after paging. A count filter needs the same definition earlier in the query.

## Options offered and your choice

TQ-018. Technical owner. Answered A. A (recommended) extend the existing paged GET endpoints with optional parameters and database predicates. B introduce dedicated search endpoints with identical authorization and pagination. C not decided yet.

**Outcome:** Approved. Option A, 2026-12-27, project chat ([owner approval](../open-questions/ANSWERS-2026-12-27-account-category-search.md#design-and-engineering-approval)).

## Decision

Use the [query and verification contract](../engineering-plan/TECH-SPEC-FEAT-006.md). Keep the default query path and current response fields. Use a grouped asset count joined by category only when count bounds are supplied. Measure on representative data before considering an index.

## Options considered

Existing list routes keep one authorization and paging contract. Dedicated routes isolate the new filters but duplicate validation and documentation. Client-only filtering misses records outside the current page.

## Consequences

Older clients continue to work. The grouped query can cost more than counting one page. A filtered total must count categories exactly once, including empty categories.

## Verification

Compare rows, displayed counts and totals against independent fixture counts. Compare unfiltered responses before and after. Review query plans, date boundaries, escaping, authorization and pagination under the project quality matrix.

## Revisit when

Revisit if measured latency exceeds the approved target or a consumer needs a different search contract.
