# FEAT-006: Account and category search and filters

- **Status:** Done
- **Date:** 2026-12-27
- **Epic:** None
- **Depends on:** [FEAT-001](FEAT-001-foundation-access.md), [FEAT-002](FEAT-002-asset-registry.md)
- **Issue:** [#216](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/216)

## Summary
Help administrators find accounts and categories across all list pages. The requester asked for planning before implementation in project chat on 2026-12-27. The business owner answered all three scope questions. [Business Analysis approved](../open-questions/ANSWERS-2026-12-27-account-category-search.md) on 2026-12-27.

## In scope
- Accounts: search name and username, filter by role (system administrator or viewer), active or inactive status, and date.
- Categories: search Arabic name, English name and optional description, filter by date, asset count and description presence.
- Both lists have one partial search box and independent creation and last-update ranges.

## Out of scope
Changes to permissions, account or category editing, asset and map behavior, and category options in asset forms and filters.

## Business questions

Owner for all questions: client / business owner. Status: Answered. [Written owner response](../open-questions/ANSWERS-2026-12-27-account-category-search.md) selects A in every row.

| ID | Question | Options in preference order |
| --- | --- | --- |
| BQ-041 | How should text match? | One partial-match box across the listed fields in either interface language / separate field inputs / not decided yet |
| BQ-042 | Which dates should each list support? | Independent creation and last-update ranges / creation only / not decided yet |
| BQ-043 | Which additional category filters are useful? | Minimum and maximum asset count including zero, plus description present or missing / count only / neither / not decided yet |

## Business Analysis amendment approved on 2026-12-27

Reuse existing permissions, ten-row pages, newest-first default and sortable columns. Adjust the two management lists and their totals. New controls cover account role and status, text matching, both dates and category-specific filters. Remove nothing. The earlier list decision excluded search from its own scope. This addition preserves all its existing rules.

The following scenarios were approved with Business Analysis. Use case-insensitive Latin matching as in asset search. A blank query or unset filter imposes no restriction. Date boundaries use Riyadh time. Count bounds are inclusive and individually optional. Reject negative or fractional counts and reversed ranges with a field error. Keep the last valid results until corrected.

## Approved review scenarios
- Find an account by part of its username on a later page, then narrow to inactive viewers. Require all selected filters and any one matching text field.
- Find an English category name in the Arabic interface. A missing description must not hide a name match. Check a description-only match and a category with zero assets.
- Include both boundary days in the existing project time zone, allow one open end and flag reversed dates.
- Apply criteria before pagination, return to page one on change, preserve sorting and update totals. Show a clear no-results state and allow clearing all criteria. Confirm asset pickers still offer all categories.

- Start with 23 matches and verify pages of 10, 10 and 3. Change a filter on the third page to leave two matches and verify page one, total two and unchanged sort.
- Combine a creation range and an update range. Exclude rows matching only one. Check records just before and at local midnight following the end date.
- Clear an empty result and verify the full authorized list returns. Verify existing role restrictions and that neither list affects the other.

## Delivery outline
1. Review the Business Analysis amendment. [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md) explicitly excluded these controls. Preserve its paging and sorting rules when extending scope.
2. Reuse existing list and asset filter patterns. Adjust both management lists and their result counts. New work covers field-specific criteria and combined-filter checks. Remove nothing.
3. After business approval, review both layouts and plan list query changes, validation, and manual verification. Obtain the required design and engineering approvals before implementation. On 2026-12-27 the owner's written no-testing directive ([TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md)) removed all automated tests; verification uses builds, type checks, lint/format, and manual/runtime checks.

## Measurement
2026-12-27 Business Analysis package prepared. No application changes. Human and AI time, tool totals, tokens, cost and rework were not reliably measured.

## Review package

[Visual review](../product-design/README.md) and [engineering plan](../engineering-plan/TECH-SPEC-FEAT-006.md) received [owner approval](../open-questions/ANSWERS-2026-12-27-account-category-search.md#design-and-engineering-approval) on 2026-12-27. [Execution authorized](../open-questions/ANSWERS-2026-12-27-account-category-search.md#execution-authorization) for the complete feature on 2026-12-27.
