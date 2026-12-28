# Feature Technical Specification — FEAT-004 Dashboard

- **Status:** Approved — technical owner written approval recorded 2026-12-16
- **Date:** 2026-12-16
- **Feature:** [FEAT-004 Dashboard](../features/FEAT-004-dashboard.md)
- **Stage approval:** recorded in [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md); Product Design and DS decisions were approved separately on 2026-12-16
- **PRDs:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-008](../prds/PRD-008-dashboard-visibility.md), [PRD-018](../prds/PRD-018-asset-soft-deletion.md), [PRD-029](../prds/PRD-029-dashboard-indicators.md), [PRD-030](../prds/PRD-030-dashboard-zero-count-display.md), [PRD-031](../prds/PRD-031-dashboard-total-scope.md), [PRD-037](../prds/PRD-037-role-based-landing-and-dashboard-home.md), [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md), [PRD-042](../prds/PRD-042-date-display-and-timezone.md)
- **Related technical decisions:** [TDR-002](../tdrs/TDR-002-react-vite-spa.md), [TDR-006](../tdrs/TDR-006-tanstack-query.md), [TDR-008](../tdrs/TDR-008-postgres-postgis.md), [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [TDR-013](../tdrs/TDR-013-typeorm-migrations.md), [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md), [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md)
- **Architecture and data:** [ARCH-003](../ARCHITECTURE.md#arch-003), [ARCH-006](../ARCHITECTURE.md#arch-006), [ARCH-030](../ARCHITECTURE.md#arch-030), [ARCH-031](../ARCHITECTURE.md#arch-031), [ARCH-039](../ARCHITECTURE.md#arch-039), [ARCH-040](../ARCHITECTURE.md#arch-040), [ARCH-044](../ARCHITECTURE.md#arch-044), [DB-007](../DATABASE.md#db-007), [DB-010](../DATABASE.md#db-010), [DB-011](../DATABASE.md#db-011), [DB-017](../DATABASE.md#db-017), [DB-018](../DATABASE.md#db-018)
- **Design system:** [components.md](../design-system/components.md), [colors.md](../design-system/colors.md), [DS-022](../design-system/README.md#ds-022), [DS-028](../design-system/README.md#ds-028), [DS-029](../design-system/README.md#ds-029), [DS-033](../design-system/README.md#ds-033), [DS-037](../design-system/README.md#ds-037), [DS-038](../design-system/README.md#ds-038)

## 1. Scope and outcomes

The dashboard is the shared home page and landing destination for both roles. It displays exactly three indicator groups derived from live non-deleted asset data: total assets, assets by category (every category, zero counts shown), and assets by status (all three fixed statuses, zero counts shown) ([PRD-008](../prds/PRD-008-dashboard-visibility.md), [PRD-029](../prds/PRD-029-dashboard-indicators.md), [PRD-030](../prds/PRD-030-dashboard-zero-count-display.md), [PRD-031](../prds/PRD-031-dashboard-total-scope.md), [PRD-037](../prds/PRD-037-role-based-landing-and-dashboard-home.md)). Soft-deleted assets are excluded from the total and every count ([PRD-018](../prds/PRD-018-asset-soft-deletion.md)).

## 2. Affected components

### Backend (`backend/src/modules/dashboard/`)

| Path | Responsibility |
|---|---|
| `dashboard.controller.ts` | `GET /api/v1/dashboard/summary`, authenticated, both roles |
| `dashboard.service.ts` | Aggregation method returning full zero-filled response |
| `data-access/` (if needed) | Parameterized SQL aggregate queries against `assets` and `asset_categories` using indexes [DB-011](../DATABASE.md#db-011) |

### Frontend (`frontend/src/features/dashboard/`)

| Path | Responsibility |
|---|---|
| `frontend/src/features/dashboard/pages/dashboard-page.tsx` | Home page at `/`; welcome header with role, quick-access cards, four KPI tiles, category breakdown, status breakdown |
| `frontend/src/features/dashboard/components/` | KPI tiles, category breakdown with full table + accessible chart, status breakdown with full table + badges |
| `frontend/src/features/dashboard/api/` | TanStack Query hook with key `['dashboard','summary']`; fetches `/dashboard/summary` |
| `frontend/src/features/dashboard/index.ts` | Public entry point |
| `frontend/src/app/router.tsx` | Index route `/` renders the dashboard for both authenticated roles; no role-based redirect away from `/` |

## 3. Functional design

### 3.1 Indicator definitions

- **Total number of assets:** `COUNT(*)` of `assets` where `deleted_at IS NULL`; includes every status, including Out of service ([PRD-029](../prds/PRD-029-dashboard-indicators.md), [PRD-031](../prds/PRD-031-dashboard-total-scope.md)).
- **Number of assets by category:** for every row in `asset_categories`, the count of non-deleted assets with that `category_id`; categories with count 0 are included explicitly. A category whose only assets are soft-deleted shows 0. Categories are all listed regardless of any pagination on the category management page ([PRD-030](../prds/PRD-030-dashboard-zero-count-display.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md)).
- **Number of assets by status:** for the fixed enum values `good`, `needs_maintenance`, `out_of_service`, counts of non-deleted assets; all three statuses always appear, including count 0, in a stable order ([PRD-014](../prds/PRD-014-asset-statuses.md), [PRD-030](../prds/PRD-030-dashboard-zero-count-display.md)).
- **Computation:** one backend endpoint computes all aggregates in a single request so one dashboard load is internally consistent; queries filter `deleted_at IS NULL` on every count and use the indexes on `category_id`, `status`, and `created_at` where applicable. No cached/denormalized totals table is introduced in the first release; at 50 accounts and 10,000 assets the aggregate query is expected to run well within the page-load target observed manually under [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md) ([ARCH-044](../ARCHITECTURE.md#arch-044), [TDR-008](../tdrs/TDR-008-postgres-postgis.md)).

### 3.2 Response contract

`GET /api/v1/dashboard/summary` returns HTTP 200:

```json
{
  "total": 120,
  "byCategory": [
    { "categoryId": "uuid", "nameAr": "أعمدة الإنارة", "nameEn": "Light poles", "count": 80 },
    { "categoryId": "uuid", "nameAr": "الأشجار", "nameEn": "Trees", "count": 0 }
  ],
  "byStatus": [
    { "status": "good", "count": 100 },
    { "status": "needs_maintenance", "count": 15 },
    { "status": "out_of_service", "count": 5 }
  ]
}
```

`byCategory` includes every category ordered deterministically (`created_at` ascending / id for stable display, with localized name shown client-side in the active language); `byStatus` always contains all three statuses in the order above. Both roles receive the same response; unauthenticated requests return 401.

### 3.3 Dashboard home UI

- `/` requires authentication and renders the same read-only dashboard home for System Admin and Viewer; both roles land on `/` immediately after successful sign-in. The Viewer navigation includes Dashboard, Assets, and Map. Opening an admin-only route as Viewer shows the not-authorized view and stays signed in ([PRD-037](../prds/PRD-037-role-based-landing-and-dashboard-home.md), [PRD-007](../prds/PRD-007-unauthorized-access-handling.md), [ARCH-039](../ARCHITECTURE.md#arch-039)).
- Layout ([DS-033](../design-system/README.md#ds-033)): welcome header with localized role label, quick-access cards to Assets and Map (and Categories/Accounts for System Admin), then four compact KPI tiles in one non-stretching row — Total assets, Good, Needs maintenance, Out of service ([DS-029](../design-system/README.md#ds-029)) — then the category breakdown and status breakdown.
- Category breakdown lists every category with its count including 0; long category lists scroll inside a fixed-height card rather than stretching the page ([DS-028](../design-system/README.md#ds-028)). Status breakdown lists all three statuses with their badge color/glyph and count, including 0. Each breakdown includes a full table/text summary; any simple chart is accessible and never the only way to read a value ([DS-022](../design-system/README.md#ds-022), [PRD-029](../prds/PRD-029-dashboard-indicators.md)). No drill-down/filtering is required; quick-access cards are navigation links only.
- No edit/create/delete controls appear on the dashboard for either role; it is read-only. Viewer cannot get any mutation affordance or API permission through the dashboard.
- Loading state: skeleton tiles/cards; error state: inline alert with retry action; empty system (no assets yet): total 0 and all seeded categories/statuses still listed with 0 counts; no "empty dashboard" hiding categories ([DS-038](../design-system/README.md#ds-038)).
- Arabic/English localization: labels, role name, category names (both names available; display the active locale's name), status labels, dates if any, and error messages exist in both languages; RTL/LTR layout and responsive mobile stacking ([PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md)).
- Cache invalidation: any asset create/edit/status change/photo?/soft delete invalidates the `['dashboard','summary']` query key so returning to `/` shows current counts ([TDR-006](../tdrs/TDR-006-tanstack-query.md), [ARCH-030](../ARCHITECTURE.md#arch-030)).

## 4. API contracts

| Method and path | Role | Request | Success response | Errors |
|---|---|---|---|---|
| `GET /api/v1/dashboard/summary` | authenticated (System Admin and Viewer) | none | 200 `{ total, byCategory[], byStatus[] }` | 401 unauthenticated; 500 generic envelope |

DTO/response shapes are defined in section 3.2 and [PROJECT-TECHNICAL-SPEC.md](PROJECT-TECHNICAL-SPEC.md#3-api-conventions-and-contracts).

## 5. Validation and limits

The dashboard endpoint accepts no body or query parameters (unknown query parameters are ignored or rejected by whitelist policy; no filter/pagination is part of the contract). Counts are non-negative integers. There is no dashboard-specific validation limit; asset data limits are enforced in [TECH-SPEC-FEAT-002.md](TECH-SPEC-FEAT-002.md) and [PROJECT-TECHNICAL-SPEC.md](PROJECT-TECHNICAL-SPEC.md#validation-and-input-limits).

## 6. Verification and completion criteria

Per [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md) (2026-12-27), no automated tests, test files, or test tooling exist or are created; verification uses production builds, type checks, ESLint, Prettier where configured, and concise manual/runtime checks recorded in the task Implementation record:

- **Backend runtime checks:** returns 401 unauthenticated; returns 200 for Viewer and System Admin with identical counts; total includes Good + Needs maintenance + Out of service; soft-deleted assets excluded from total and from all category/status counts; category with zero assets appears with count 0; category whose only assets are soft-deleted appears with 0; all three statuses always present including zeros; category count sums equal total; status count sums equal total; DB aggregate uses one endpoint/consistent snapshot.
- **Frontend manual/runtime checks:** both roles render the same dashboard at `/` after sign-in; role label localized; four KPI tiles show total + three status counts; zero-count category/status displayed as `0`; category list contained in scrollable fixed-height card; loading skeleton, error-with-retry, and no-assets state (all categories/statuses still listed with 0); no mutation controls; accessible table/chart labels; RTL/LTR and mobile stacking; query invalidation refreshes counts after asset mutation.
- **Manual end-to-end walkthrough:** System Admin and Viewer sign in and land on `/`; both see the same dashboard counts; a soft-deleted asset is no longer counted; zero counts are visible.
- **Performance:** dashboard page load ≤3 s is observed manually with the seeded 50 accounts/10,000 assets and recorded in the task Implementation record under [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md); no automated harness (the former `TASK-023` harness was removed by [TASK-114](../tasks/TASK-114-remove-all-testing-tooling-and-evidence.md)).
- **Completion criteria:** build, type-check, lint/format pass; the runtime/manual checks above pass and are recorded in the task record; supported-browser checks are manual ([PRD-073](../prds/PRD-073-supported-browsers.md)); OpenAPI documents the endpoint; no dashboard-only computed client-side totals diverging from backend response.

## 7. Dependencies

- [FEAT-001](../features/FEAT-001-foundation-access.md) auth, route guards, i18n/RTL shell; [FEAT-002](../features/FEAT-002-asset-registry.md) asset/category schema and mutations for cache invalidation; [TASK-026](../tasks/TASK-026-dashboard-aggregates-backend.md) (backend aggregates), [TASK-027](../tasks/TASK-027-dashboard-home-frontend.md) (frontend home/landing); schema `TASK-005`; seed `TASK-010` for empty-state/demo volumes.
- Database indexes/constraints from `DB-007`, `DB-010`, `DB-011`, `DB-017`, `DB-018`.

## 8. v1 reuse classification (Reuse / Adjust / Remove / New)

- **Reuse:** dashboard page shell/cards, KPI tile and chart/table components, status badge styling, TanStack Query hook pattern, quick-access navigation cards.
- **Adjust:** indicators now count all non-deleted assets regardless of status (including Out of service) and exclude soft-deleted from every count; every category and all three statuses shown including zeros; dashboard is home `/` for both roles with identical read-only content; zero-count list in fixed-height scrolling card; four KPI tiles (Total + three statuses).
- **Remove:** role-based redirect from `/` to a different landing page; any separate home page; hiding zero-count categories/statuses; edit controls on dashboard.
- **New:** single aggregate endpoint response shape with zero-filled categories/statuses; explicit loading/empty/error states; accessible table + optional chart; shared landing for both roles; query invalidation after asset mutations.

## 9. Open items

All technical decisions referenced here are Approved with the Engineering Planning stage (technical owner, 2026-12-16; [approval record](../open-questions/APPROVALS-2026-12-16.md)), including deterministic `byCategory` ordering (`created_at` ascending / id). Sidebar/quick-access card visual composition and any chart style beyond the design-system requirements were approved with the Product Design / Design System stage on 2026-12-16; [DS-040](../design-system/README.md#ds-040) was approved on 2026-12-18 ([answer](../open-questions/ANSWERS-2026-12-18-visual-parity.md), superseding [DS-011](../design-system/README.md#ds-011)); all 27 original tasks' Q1 planning decisions were answered in writing on 2026-12-17 (option A, [answers](../open-questions/ANSWERS-2026-12-17-tasks.md)), and [TASK-028](../tasks/TASK-028-vite-dev-api-proxy.md) was answered on 2026-12-18; the seven parity Q1s were answered option A on 2026-12-18 ([owner answer](../open-questions/ANSWERS-2026-12-18-parity-tasks-and-stage.md)). Current task status is tracked in [tasks/README.md](../tasks/README.md). On 2026-12-27 the owner's written directive removed all automated testing ([TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md)); the former test harness [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md) was superseded by [TASK-114](../tasks/TASK-114-remove-all-testing-tooling-and-evidence.md), and verification is build/typecheck/lint/format plus manual/runtime checks.

## Dashboard contract extension (2026-12-27)

[TDR-048](../tdrs/TDR-048-extend-dashboard-summary-for-filters.md) extends the original summary with optional categoryId, status, from and to. See [FEAT-009](TECH-SPEC-FEAT-009.md). Calls without parameters retain the original behavior.
