# TASK-108: Account list search and filter API

- **Status:** Done
- **Date:** 2026-12-27
- **Feature:** [FEAT-006](../features/FEAT-006-account-category-search.md)
- **Kind:** Build
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [PRD-059](../prds/PRD-059-account-category-text-search.md), [PRD-060](../prds/PRD-060-account-category-date-ranges.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [PRD-042](../prds/PRD-042-date-display-and-timezone.md), [TDR-044](../tdrs/TDR-044-management-list-queries.md), [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md)
- **Touches:** backend/src/modules/users/dto/list-users-query.dto.ts, backend/src/modules/users/users.service.ts, backend/test/users/users.e2e-spec.ts
- **Thread:** None
- **Issue:** [#217](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/217)

## What

Extend GET /users to search account names and usernames and intersect role, status and both date ranges before pagination.

**Out of scope:** Changes to permissions, mutation contracts, category picker behavior, database schema or deployment.

## Why

Administrators need matches across every page without exposing credentials or bypassing role restrictions. See the [engineering plan](../engineering-plan/TECH-SPEC-FEAT-006.md).

## How

Extend validation and OpenAPI. Apply grouped name/username matching, role, status and both date ranges to the existing authorized query before counting. Keep reusable date handling independent of account fields.

Follow the [engineering plan](../engineering-plan/TECH-SPEC-FEAT-006.md) for query behavior, error handling and test conditions. Run the changed-scope checks from [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md), including relevant tests, lint and type checks. Record results before completion.

## Acceptance criteria

- **Given** inactive viewers and active administrators across pages, **When** filtering by username fragment, role and status together, **Then** only matching accounts appear with the correct total. Assert no password material, unchanged defaults and invalid-input responses.
- **Given** a single Riyadh date, **When** records straddle both midnights, **Then** only records inside that day match.
- **Given** reversed dates or an invalid role, **When** queried, **Then** the API returns a field-specific 400. Verify anonymous and viewer denials separately.

## Blockers

None

## Open questions

None

## Planning decisions

Fully determined by the [engineering plan](../engineering-plan/TECH-SPEC-FEAT-006.md) and [owner approval](../open-questions/ANSWERS-2026-12-27-account-category-search.md#design-and-engineering-approval) on 2026-12-27. TQ-020 option A requires sequential delivery. Estimated effort including tests: 3-5 h. No execution authorized by planning approval.

## Spec changes

None

## Implementation record

- **Started:** 2026-12-27
- **Finished:** 2026-12-27
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| backend/src/common/search/management-list-query.ts | Created | Reusable date validation, literal search and Riyadh intervals |
| backend/src/modules/users/dto/list-users-query.dto.ts | Updated | Filter validation and OpenAPI |
| backend/src/modules/users/users.service.ts | Updated | Apply filters before count and pagination |
| backend/test/users/users.e2e-spec.ts | Updated | Boundary and combination tests |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | **Given** inactive viewers and active administrators across pages, **When** filtering by username fragment, role and status together, **Then** only matching accounts appear with the correct total. Assert no password material, unchanged defaults and invalid-input responses. | Account integration tests for combined predicates, literal wildcards and paging | Pass |
| 2 | **Given** a single Riyadh date, **When** records straddle both midnights, **Then** only records inside that day match. | Riyadh midnight fixtures and independent update range | Pass |
| 3 | **Given** reversed dates or an invalid role, **When** queried, **Then** the API returns a field-specific 400. Verify anonymous and viewer denials separately. | Field errors, repeated search, anonymous and viewer authorization tests | Pass |

Commands run: Backend build, tsc --noEmit and changed-file ESLint passed. Jest test/users/jest-e2e.json passed 27/27 against temporary isolated PostgreSQL with PostGIS.

### Deviations
Added the shared management list helper in common/search as planned for reuse. TEST_DATABASE_URL was absent, so verification used a disposable local cluster.

### Follow-ups
None
