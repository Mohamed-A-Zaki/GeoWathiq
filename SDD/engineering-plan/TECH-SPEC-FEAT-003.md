# Feature Technical Specification — FEAT-003 Interactive map

- **Status:** Approved — technical owner written approval recorded 2026-12-16
- **Date:** 2026-12-16
- **Feature:** [FEAT-003 Interactive map](../features/FEAT-003-geo-map.md)
- **Stage approval:** recorded in [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md); Product Design and DS decisions were approved separately on 2026-12-16
- **PRDs:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-007](../prds/PRD-007-unauthorized-access-handling.md), [PRD-018](../prds/PRD-018-asset-soft-deletion.md), [PRD-020](../prds/PRD-020-asset-photo.md), [PRD-022](../prds/PRD-022-asset-search-and-filtering.md), [PRD-024](../prds/PRD-024-map-assets-by-status.md), [PRD-025](../prds/PRD-025-map-asset-details.md), [PRD-026](../prds/PRD-026-map-search-and-filtering.md), [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md), [PRD-073](../prds/PRD-073-supported-browsers.md), [PRD-042](../prds/PRD-042-date-display-and-timezone.md)
- **Related technical decisions:** [TDR-002](../tdrs/TDR-002-react-vite-spa.md), [TDR-006](../tdrs/TDR-006-tanstack-query.md), [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [TDR-015](../tdrs/TDR-015-leaflet-openstreetmap.md), [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md), [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md), [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md)
- **Architecture and data:** [ARCH-003](../ARCHITECTURE.md#arch-003), [ARCH-023](../ARCHITECTURE.md#arch-023), [ARCH-030](../ARCHITECTURE.md#arch-030), [ARCH-031](../ARCHITECTURE.md#arch-031), [ARCH-039](../ARCHITECTURE.md#arch-039), [ARCH-040](../ARCHITECTURE.md#arch-040), [ARCH-043](../ARCHITECTURE.md#arch-043), [DB-006](../DATABASE.md#db-006), [DB-007](../DATABASE.md#db-007), [DB-011](../DATABASE.md#db-011), [DB-013](../DATABASE.md#db-013), [DB-018](../DATABASE.md#db-018)
- **Design system:** [icons.md / iconography.md](../design-system/iconography.md), [colors.md](../design-system/colors.md), [components.md](../design-system/components.md), [DS-007](../design-system/README.md#ds-007), [DS-032](../design-system/README.md#ds-032), [DS-037](../design-system/README.md#ds-037), [DS-038](../design-system/README.md#ds-038)

## 1. Scope and outcomes

The Interactive map shows every non-deleted asset at its stored coordinates, visually distinguished by status, with an always-visible legend, read-only asset details on marker selection, and the same search/filter rules as the asset list for both roles ([PRD-024](../prds/PRD-024-map-assets-by-status.md), [PRD-025](../prds/PRD-025-map-asset-details.md), [PRD-026](../prds/PRD-026-map-search-and-filtering.md)). Soft-deleted assets never appear ([PRD-018](../prds/PRD-018-asset-soft-deletion.md)). The map does not mutate assets.

## 2. Affected components

### Backend

The map has **no separate backend module** ([ARCHITECTURE.md domain map](../ARCHITECTURE.md#domain-map)); it consumes endpoints in the `assets` module:

| Endpoint | Responsibility |
|---|---|
| `GET /api/v1/assets/map` | All non-deleted assets matching shared `search`, `categoryId`, `status`, `from`, `to` filters; minimal map fields; no pagination |
| `GET /api/v1/assets/:id` | Details on marker selection, including category, photo URL, notes, registration date |
| `GET /api/v1/photos/:key` | Authenticated photo streaming for details panel |

Filter/normalization/date logic is shared with `GET /api/v1/assets` in the assets service and data-access layer ([TECH-SPEC-FEAT-002.md](TECH-SPEC-FEAT-002.md), [DB-011](../DATABASE.md#db-011)).

### Frontend (`frontend/src/features/map/`)

| Path | Responsibility |
|---|---|
| `frontend/src/features/map/pages/map-page.tsx` | Map screen at `/map`, filter state synced to query params or local state, loading/empty/error states |
| `frontend/src/features/map/components/` | Leaflet map canvas, status markers (`divIcon` with color + status glyph), clustering layer, text legend, details panel, legend toggle-free always-visible legend |
| `frontend/src/features/map/api/` | TanStack Query hooks for map feed and asset detail, query keys `['assets','map',filters]` and `['assets','detail',id]` |
| `frontend/src/features/map/lib/` | Marker icon mapping, cluster configuration, map bounds/zoom helpers |
| `frontend/src/features/map/index.ts` | Public feature entry point |

Shared filter controls come from the shared component/filter helpers built with the asset list so both screens use identical search, category, status, date-range, and Arabic-normalization semantics ([PRD-026](../prds/PRD-026-map-search-and-filtering.md)).

## 3. Functional design

### 3.1 Map display

- Leaflet via `react-leaflet`, using `VITE_TILE_URL` (configurable OSM-compatible tile URL) and `VITE_TILE_ATTRIBUTION`; no hard-coded tile host in components; a future KSA-hosted tile endpoint can be substituted by configuration ([TDR-015](../tdrs/TDR-015-leaflet-openstreetmap.md), [ARCH-027](../ARCHITECTURE.md#arch-027)).
- Initial view covers Saudi Arabia (bounds derived from the shared KSA boundary polygon/outer bounds); map supports pan/zoom; map tiles and map content are not mirrored in RTL ([TDR-015](../tdrs/TDR-015-leaflet-openstreetmap.md), [DS-031](../design-system/README.md#ds-031)).
- Every non-deleted asset from `GET /api/v1/assets/map` is represented at its stored latitude/longitude. Markers distinguish the three statuses by both color and glyph (shape/icon), never color alone: Good green, Needs maintenance amber, Out of service red per design tokens; the marker uses a self-contained `divIcon` with isolated stacking context ([DS-007](../design-system/README.md#ds-007), [DS-032](../design-system/README.md#ds-032), [PRD-024](../prds/PRD-024-map-assets-by-status.md)).
- An always-visible text legend maps the three status colors/glyphs to localized status names in Arabic and English.
- Marker clustering (`leaflet.markercluster` via a React wrapper as the planned implementation choice, confirmed in the implementation task) groups nearby markers at low zoom and expands as the user zooms; cluster symbols remain legible over the map and the marker layer must handle 10,000 assets under the performance conditions ([TDR-015](../tdrs/TDR-015-leaflet-openstreetmap.md), [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md)).
- No asset editing/creation/deletion from the map for either role; Viewer sees the same read-only map.

### 3.2 Search and filters

- Reuse the exact asset-list filter controls and rules ([PRD-022](../prds/PRD-022-asset-search-and-filtering.md)): text search (partial, case-insensitive asset name/number with Arabic/English normalization), category select from complete options, status select, and registration-date range with independent `from`/`to` bounds interpreted in Riyadh timezone; combining search and filters narrows markers by AND.
- Search/filter changes query `GET /api/v1/assets/map`; list pagination is not applied on the map because every matching asset must be visible. Clearing search/filters restores all non-deleted assets.
- When no asset matches, the map area shows the localized empty state with a clear-filters action; map controls/legend remain usable. On request error, show an inline error with retry while preserving applied filters ([DS-038](../design-system/README.md#ds-038)).
- Search/filter results must appear within 2 seconds when observed manually with the seeded initial volume of 10,000 assets under [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md); loading state shown while the map feed is pending.

### 3.3 Marker selection and details panel

- Selecting a marker opens a read-only details panel (side panel on desktop, sheet/full-width on small screens) and highlights the selected marker. Details show: asset number, name, category (localized active-language name), status badge, photo when present (or explicit no-photo placeholder), notes when present (omitted/empty state when absent), and registration date displayed `DD/MM/YYYY` in Asia/Riyadh ([PRD-025](../prds/PRD-025-map-asset-details.md), [PRD-042](../prds/PRD-042-date-display-and-timezone.md)).
- Details come from `GET /api/v1/assets/:id` (or complete detail fields returned by the map feed) and are display-only; there are no edit/delete buttons in the panel for either role. Closing the panel clears selection.
- Photo display uses `photoUrl` from the API pointing at authenticated `GET /api/v1/photos/:key`; if the photo fails to load, the panel shows the no-photo state without breaking details.
- Opening `/map?asset=<id>` (for example the "View on map" link of the standalone `/assets/:id` details page, [PRD-049](../prds/PRD-049-standalone-asset-details-page.md)) selects that asset: the read-only details panel loads the asset from `GET /api/v1/assets/:id` even when active filters exclude it from the plotted feed, and when its marker is plotted the map expands its cluster, centers/zooms to it once, and highlights the marker ([TASK-056](../tasks/TASK-056-map-locate-selected-asset.md)); demo-seeded photos use the flat `GET /api/v1/photos/:key` contract ([TASK-054](../tasks/TASK-054-demo-photo-storage-flat-keys.md)).

### 3.4 Roles, routing, responsive behavior

- `/map` is accessible to both `viewer` and `system_admin`; unauthenticated access redirects to `/login`; the route guard mirrors backend authentication ([PRD-007](../prds/PRD-007-unauthorized-access-handling.md), [ARCH-031](../ARCHITECTURE.md#arch-031)).
- Both Arabic RTL and English LTR render correctly; controls follow reading direction; map tiles/attribution remain unmirrored; Leaflet controls use localized accessible labels where custom.
- Mobile: map occupies usable viewport height, filter controls collapse/stack accessibly, details panel becomes a sheet; touch targets ≥44 px ([PRD-005](../prds/PRD-005-responsive-web-access.md), [DS-039](../design-system/README.md#ds-039)).
- Accessibility: map has an accessible name and instructions, keyboard access to filter controls and details panel, status markers expose status in accessible text (legend and details), focus moves to details panel on selection and returns to marker/trigger on close ([DS-017](../design-system/README.md#ds-017), [accessibility.md](../design-system/accessibility.md)).

## 4. API contracts

| Method and path | Role | Query/body | Response | Errors |
|---|---|---|---|---|
| `GET /api/v1/assets/map` | authenticated (both roles) | `search?`, `categoryId?`, `status?`, `from?`, `to?` | `{ items: [{ id, assetNumber, name, status, categoryId, latitude, longitude }] }` | 400 invalid filter/date; 401 unauthenticated |
| `GET /api/v1/assets/:id` | authenticated | path UUID | `AssetResponse` with `category`, `location`, `photoUrl`, `notes`, `createdAt` | 404 missing/soft-deleted |
| `GET /api/v1/photos/:key` | authenticated | path key | Image bytes with `Content-Type`, `X-Content-Type-Options: nosniff` | 401, 404 |

`AssetResponse` and search/filter DTO semantics are defined in [PROJECT-TECHNICAL-SPEC.md](PROJECT-TECHNICAL-SPEC.md#3-api-conventions-and-contracts) and [TECH-SPEC-FEAT-002.md](TECH-SPEC-FEAT-002.md). Map feed includes only markers for non-deleted assets; detail endpoint excludes soft-deleted assets.

## 5. Validation and limits

The map does not accept mutation input. Query validation mirrors the asset list: `search` trimmed/treated as empty when blank, `categoryId` UUID, `status` enum, `from`/`to` valid `YYYY-MM-DD` dates with `from <= to`, all optional and combined with AND. No limit is placed on the number of returned markers at the initial 10,000-asset volume; page size 10 applies only to the list endpoint ([PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md)).

## 6. Verification and completion criteria

Per [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md) (2026-12-27), no automated tests, test files, or test tooling exist or are created; verification uses production builds, type checks, ESLint, Prettier where configured, and concise manual/runtime checks recorded in the task Implementation record:

- **Backend runtime checks:** map feed excludes soft-deleted assets, returns all matching assets without pagination, and matches the same filtered results as `GET /api/v1/assets` (ignoring list paging) for search/category/status/date combinations; invalid query 400; both roles allowed; unauthenticated 401; detail of soft-deleted 404; photo route requires auth.
- **Frontend manual/runtime checks:** Leaflet wrapper renders markers with three distinct status color+glyph and legend text; cluster helper groups points at low zoom and separates at high zoom; marker click loads/reveals read-only details (with photo, without photo, without notes) and no edit controls; shared filter bar updates markers; empty state with clear action restores all; error state retry; RTL/LTR shell and unmirrored map; keyboard/focus behavior and mobile layout.
- **Manual end-to-end walkthrough:** both roles open `/map`; markers visible; filter to one category/status; empty state; select marker shows details; no mutation controls visible; Viewer remains read-only; map tiles load from configured URL.
- **Performance:** map page load and map search/filter timings (≤3 s page load, ≤2 s search/filter) are observed manually with the seeded 10,000 assets and recorded with environment and cold/warm context in the task Implementation record under [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md); no automated harness or median/p95 fixture exists.
- **Completion criteria:** build, type-check, lint/format pass; the runtime/manual checks above pass and are recorded in the task record; no console errors; supported-browser checks are manual ([PRD-073](../prds/PRD-073-supported-browsers.md)); tile URL configuration verified by overriding `VITE_TILE_URL`.

## 7. Dependencies

- [FEAT-001](../features/FEAT-001-foundation-access.md) auth/route guards/i18n/RTL; [FEAT-002](../features/FEAT-002-asset-registry.md) asset data model, search/filter service, photo serving, and shared filter components.
- Planned tasks: `TASK-017` (map canvas/markers/clustering), `TASK-019` (map page/filters/details); backend filter endpoints in `TASK-015`; assets detail/photo in `TASK-013`/`TASK-012`; shared filter UI in `TASK-025`.
- External: OSM-compatible tile endpoint via configured URL; no geocoding service.

## 8. v1 reuse classification (Reuse / Adjust / Remove / New)

- **Reuse:** Leaflet/React-Leaflet map foundation, status-colored markers concept, details panel layout, asset filter primitives, API client/query patterns.
- **Adjust:** markers now encode status by color + glyph and cluster at 10,000-asset volume; legend always visible; map uses all non-deleted assets; shared filter bar reused from the asset list; both roles get the same read-only map and details (including asset without photo/notes).
- **Remove:** any map edit/create affordance; any separate map-only search/filter rules; requirement that details show a photo.
- **New:** map feed endpoint with no pagination and shared filters; clustering layer/configuration; explicit loading/empty/error and read-only states; authenticated photo display in details; configurable tile URL and future KSA tile substitution.

## 9. Open items

All technical decisions referenced here are Approved with the Engineering Planning stage (technical owner, 2026-12-16; [approval record](../open-questions/APPROVALS-2026-12-16.md)). The clustering library is planned as `leaflet.markercluster`; detail fetch strategy, max zoom/cluster radius, tile attribution text, and initial zoom/center derived from KSA bounds are implementation details to record in the map tasks. Product Design and [DS-001](../design-system/README.md#ds-001) to [DS-039](../design-system/README.md#ds-039) were approved separately on 2026-12-16, and [DS-040](../design-system/README.md#ds-040) was approved on 2026-12-18 ([answer](../open-questions/ANSWERS-2026-12-18-visual-parity.md), superseding [DS-011](../design-system/README.md#ds-011)); all 27 original tasks' Q1 planning decisions were answered in writing on 2026-12-17 (option A, [answers](../open-questions/ANSWERS-2026-12-17-tasks.md)), and [TASK-028](../tasks/TASK-028-vite-dev-api-proxy.md) was answered on 2026-12-18; the seven parity Q1s were answered option A on 2026-12-18 ([owner answer](../open-questions/ANSWERS-2026-12-18-parity-tasks-and-stage.md)). Current task status is tracked in [tasks/README.md](../tasks/README.md). On 2026-12-27 the owner's written directive removed all automated testing ([TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md)); the former test harness [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md) was superseded by [TASK-114](../tasks/TASK-114-remove-all-testing-tooling-and-evidence.md), and verification is build/typecheck/lint/format plus manual/runtime checks.
