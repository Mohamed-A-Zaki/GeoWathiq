# Management list search and filters | Engineering review

- Feature: [FEAT-006](../features/FEAT-006-account-category-search.md)
- Date: 2026-12-27
- Status: Approved on 2026-12-27 ([owner approval](../open-questions/ANSWERS-2026-12-27-account-category-search.md#design-and-engineering-approval)). Implementation excluded.
- Sources: [PRD-059](../prds/PRD-059-account-category-text-search.md), [PRD-060](../prds/PRD-060-account-category-date-ranges.md), [PRD-061](../prds/PRD-061-category-count-description-filters.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [PRD-042](../prds/PRD-042-date-display-and-timezone.md), [TDR-044](../tdrs/TDR-044-management-list-queries.md), [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md), [visual review](../product-design/README.md). Note: verification wording updated on 2026-12-27 under the owner's written no-testing directive ([TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md)); contracts and behavior are unchanged.

## Decision register

| ID | Owner and status | Recommended A | B | C |
| --- | --- | --- | --- | --- |
| TQ-018 | Technical owner, approved A | Extend both list endpoints as below | Dedicated search endpoints | Not decided yet |
| TQ-019 | Technical owner, approved A | Reuse existing controls and URL state for validated non-text filters. Keep search text in page memory to limit username exposure in history. | Put search in the URL too, as on assets | Not decided yet |
| TQ-020 | Technical owner, approved A | Five sequential tasks, two APIs then two pages then cross-list checks | Deliver one API and page pair at a time before final checks | Not decided yet |

## API contract

Keep current authentication, administrative access, page size 10, existing sort, order, language and response envelopes. No relevance sort. Unset parameters preserve baseline behavior. Use the existing API prefix.

| GET route | Optional fields | Interpretation |
| --- | --- | --- |
| Both | search, createdFrom, createdTo, updatedFrom, updatedTo | Trim text, ignore blank text. Strict Gregorian YYYY-MM-DD dates. |
| /users | role, status | system_admin or viewer, active or inactive. One value per field. |
| /asset-categories | minAssetCount, maxAssetCount, hasDescription | Nonnegative safe integers including 0. Literal true or false. Omit for either. |

Example: GET /users?search=ali&role=viewer&status=inactive&createdFrom=2026-03-01. A matching name or username must satisfy both selections and the creation bound. GET /asset-categories?maxAssetCount=0&hasDescription=false returns only empty categories without descriptions.

Validate before querying. Reject repeated scalar keys, impossible dates, reversed bounds, invalid enums, fractions and negatives with the existing 400 field error envelope. Preserve 401 and 403 behavior. Never add raw search text to telemetry. Review HTTP logging for query redaction. Keep account responses free of credentials.

## Data and architecture impact

Reuse existing tables and timestamps. No new stored values, migrations, seed changes or indexes proposed. Follow [module boundaries](../ARCHITECTURE.md#arch-003), [feature components](../ARCHITECTURE.md#arch-023) and [query conventions](../ARCHITECTURE.md#arch-030). Extend list DTOs, OpenAPI metadata and services in place. Leave category options and other consumers unchanged.

Group OR predicates for name and username or both localized names and description. Bind parameters and escape literal percent, underscore and backslash for case-insensitive substring search. AND all active constraints before totals and paging. Treat null and trimmed empty descriptions as missing. Convert Riyadh local bounds to instants using inclusive start and exclusive next-day midnight for each timestamp. Keep the existing ID tie-breaker.

Category counts include soft-deleted assets, matching the displayed count and deletion guard. With a count bound, left join one grouped row per category and coalesce absent rows to zero. Use the same aggregate for filtering and display. Derive the total from identical predicates without offset or limit. With no count bound retain the page-count lookup. Compare plans with representative skew including many empty categories. Avoid one query per row.

## Client flow

Reuse the existing asset controls, 150 ms text debounce and localized errors. Keep list-specific fields local to each feature. Include normalized filters, text, page, sort and applicable language in each query key. Reset to page one on search, filter or clear. Preserve sort and criteria across paging. Do not let a late response or pending debounce restore cleared criteria. Never discard explicit zero or false. Retain last valid results during invalid input. Distinguish loading, retryable failure, empty list and no matches. Reconcile an out-of-range page after mutations. Search resets on leaving the page under approved option A. Keep new user-facing strings in both locale files.

## Verification conditions and delivery

Manual/runtime checks only ([TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md)); no automated tests, test files, or test tooling are created.

| Check | Fixture and observable result |
| --- | --- |
| API compatibility | Old requests retain order and shape. Viewer and anonymous clients remain denied for management data. Category options remain complete. |
| Search | Mixed Latin case, partial Arabic name, username-only and description-only hits work. Literal wildcard characters do not widen results. A blank query is neutral. |
| Dates | For March 1 Riyadh, include February 28 at 21:00 UTC and exclude March 1 at 21:00 UTC in 2026. Repeat for updated time and each open end. Check intersecting and disjoint ranges. |
| Counts | Compare 0, 1 and many, including a category with only a soft-deleted asset. Equal bounds include exact matches. Missing and present partition the list. |
| Interaction | 23 matches yield 10/10/3. A change on page three leaves two matches on page one. Clear during debounce, back navigation, slow responses, invalid and empty states, mutation refresh and separate list caches. |
| Accessibility | Keyboard-only, labels, error association, focus, live total, 360 px and desktop, Arabic RTL and English LTR. Verify assets, map and category picker regression cases. |

Use [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md) (superseding [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md)) and [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md) (superseding [PRD-040](../prds/PRD-040-performance-and-capacity-targets.md)) for verification and performance thresholds, with manual browser checks under [PRD-073](../prds/PRD-073-supported-browsers.md). Record build/typecheck/lint/format results and concise manual/runtime observations in the task Implementation record before marking any task Done; no automated tests or evidence folder is created. Release API first, manually check omitted and combined filters, then release UI. Watch list latency, validation failures and count discrepancies. Roll back UI first, then API. No data rollback. No deployment is scheduled.

## Estimate

One engineer, sequential effort including task manual checks. Accounts API 3-5 h, categories API 5-8 h, accounts UI 4-6 h, categories UI 4-6 h, integrated verification 3-5 h. Total 19-30 engineering hours. Review wait, unexpected indexing and release operations excluded. Largest uncertainty is count filtering on skewed datasets.

## Approved work breakdown

The scopes are approved for task planning. Use one task at a time. Each item includes its own applicable build/typecheck/lint/format checks and concise manual/runtime checks recorded in its Implementation record; no automated tests are created ([TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md)). Do not alter editing, deletion rules or picker contracts.

### 1. Account list API | 3-5 h

- Depends on technical approval. Sources: [PRD-059](../prds/PRD-059-account-category-text-search.md), [PRD-060](../prds/PRD-060-account-category-date-ranges.md), [TDR-044](../tdrs/TDR-044-management-list-queries.md).
- Touches: backend/src/modules/users/dto/list-users-query.dto.ts, users.service.ts in the same module, and the existing shared list query utilities if needed. No test files are created or touched.
- Extend validation and OpenAPI. Apply grouped name/username matching, role, status and both date ranges to the existing authorized query before counting. Keep reusable date handling independent of account fields.
- Acceptance: given inactive viewers and active administrators across pages, when filtering by username fragment, role and status together, then only matching accounts appear with the correct total. Assert no password material, unchanged defaults and invalid-input responses.

### 2. Category list API | 5-8 h

- Follows 1 for common validation. Sources: [PRD-059](../prds/PRD-059-account-category-text-search.md), [PRD-060](../prds/PRD-060-account-category-date-ranges.md), [PRD-061](../prds/PRD-061-category-count-description-filters.md), [TDR-044](../tdrs/TDR-044-management-list-queries.md).
- Touches: backend/src/modules/categories/dto/list-categories-query.dto.ts and categories.service.ts in that module. No test files are created or touched.
- Extend the management query only. Reuse date parsing, bind both names and optional description, apply description presence and conditional aggregate predicates. Capture an execution plan on representative fixtures.
- Acceptance: given categories with zero, one deleted and several current assets, when maximum count is zero, then only the empty category appears. Verify matching totals across page boundaries, both languages, null descriptions, no duplicate rows, invalid counts and unchanged options.

### 3. Account toolbar and list state | 4-6 h

- Depends on 1 and visual approval. Sources: [PRD-059](../prds/PRD-059-account-category-text-search.md), [PRD-060](../prds/PRD-060-account-category-date-ranges.md), [review model](../product-design/prototype/account-category-filters.html).
- Touches: frontend/src/features/users/ (types, API, hooks, AccountsPage), shared date controls if needed, and users locale files in frontend/src/shared/i18n/locales/ar and en. No test files are created or touched.
- Compose labeled role and status selectors, search and date groups. Apply normalized state to requests and cache keys. Reuse loading, reset, errors and filtered-empty behavior. Keep edit and password actions intact.
- Acceptance: given a sorted later page, when the final text change and role selection settle, then page one shows the latest combined result in the selected order. Clear cancels delayed input. Invalid dates never replace valid results.

### 4. Category toolbar and list state | 4-6 h

- Depends on 2 and follows 3 for reusable date controls. Sources: [PRD-059](../prds/PRD-059-account-category-text-search.md), [PRD-060](../prds/PRD-060-account-category-date-ranges.md), [PRD-061](../prds/PRD-061-category-count-description-filters.md), [review model](../product-design/prototype/account-category-filters.html).
- Touches: frontend/src/features/categories/ (types, API, hooks, CategoriesPage) and categories locale files in frontend/src/shared/i18n/locales/ar and en. No test files are created or touched.
- Add bilingual name/description search, date groups, two integer bounds and an all/present/missing selector. Preserve zero and false through serialization. Exercise cache refresh after edits.
- Acceptance: given the Arabic interface, when searching by an English name and selecting zero assets and missing description, then matching rows survive language change and the displayed count agrees. Clearing restores all categories without narrowing asset pickers.

### 5. Integrated manual verification check | 3-5 h

- Depends on 1-4. Sources: [PRD-059](../prds/PRD-059-account-category-text-search.md), [PRD-060](../prds/PRD-060-account-category-date-ranges.md), [PRD-061](../prds/PRD-061-category-count-description-filters.md), [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md). Touches: none (no test or e2e files are created; verification observations are recorded in the task Implementation record and this scope is superseded by [TASK-114](../tasks/TASK-114-remove-all-testing-tooling-and-evidence.md)'s no-testing removal). The former integrated test task [TASK-112](../tasks/TASK-112-management-list-regression-checks.md) was superseded by [TASK-114](../tasks/TASK-114-remove-all-testing-tooling-and-evidence.md); integrated manual checks are performed within the accepted work of scopes 1-4.
- Cover the verification matrix above manually with isolated records. Exercise keyboard, both directions, narrow screens and sorting. Verify unchanged map, asset list and form options. Record manual timing comparisons, browser versions and any skipped required checks in the Implementation record.
- Acceptance: given the completed changes, when the required build/typecheck/lint/format and manual checks are run, then all required results pass and the task record contains the recorded observations. Any required failure or missing result prevents completion.

## Approval and release boundary

The [owner approval](../open-questions/ANSWERS-2026-12-27-account-category-search.md#design-and-engineering-approval) covers visual design, technical choices and the task plan. Execution requires a separate request.

## Formal tasks

[TASK-108](../tasks/TASK-108-account-list-search-and-filter-api.md) -> [TASK-109](../tasks/TASK-109-category-list-search-and-filter-api.md) -> [TASK-110](../tasks/TASK-110-account-search-and-filter-toolbar.md) -> [TASK-111](../tasks/TASK-111-category-search-and-filter-toolbar.md); the former [TASK-112](../tasks/TASK-112-management-list-regression-checks.md) is superseded by [TASK-114](../tasks/TASK-114-remove-all-testing-tooling-and-evidence.md) (no testing; manual verification is part of each task's checks).
