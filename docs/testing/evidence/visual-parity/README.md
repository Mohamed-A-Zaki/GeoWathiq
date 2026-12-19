# TASK-035 global visual parity check evidence

- **Task:** [TASK-035](../../../../SDD/tasks/TASK-035-global-visual-check.md)
- **Date:** 2026-12-19
- **Decision:** [DS-040](../../../../SDD/design-system/README.md#ds-040)
- **Binding reference:** [geo-wathiq-v2-prototype.html](../../../../SDD/product-design/prototype/geo-wathiq-v2-prototype.html)
- **Result:** Pass. All three routed findings were answered in writing by the technical owner on 2026-12-19 (Q1 option A each; create-mode asset number stays `-` plus helper text per Q4 option A) in [ANSWERS-2026-12-19-visual-parity-follow-ups.md](../../../../SDD/open-questions/ANSWERS-2026-12-19-visual-parity-follow-ups.md) and fixed by [TASK-043](../../../../SDD/tasks/TASK-043-asset-form-registration-date-hint.md) (F-01), [TASK-044](../../../../SDD/tasks/TASK-044-mobile-page-header-action-wrap.md) (F-02), and [TASK-045](../../../../SDD/tasks/TASK-045-mobile-topbar-user-chip.md) (F-03), all `Done` on 2026-12-19. The `asset-form`, `categories`, `accounts`, and nine authenticated shell cells were recaptured (0 page errors; 132-entry manifest unchanged). The check itself did not edit application code or specs.

## Environment

| Item | Value |
|---|---|
| OS | Windows x64 |
| Node | v26.15.0 |
| App | Vite dev server `http://localhost:5173` with local backend `http://localhost:3000` |
| Map | Real Leaflet canvas with `VITE_TILE_URL='https://tile.openstreetmap.org/{z}/{x}/{y}.png'` and `VITE_TILE_ATTRIBUTION='© OpenStreetMap contributors'` |
| Prototype | Local file `SDD/product-design/prototype/geo-wathiq-v2-prototype.html` |
| Locales | Arabic RTL (`ar`) and English LTR (`en`) |
| Viewports | Desktop 1440x900 (>980px), compact 900x900 (<=980px), mobile 390x844 (<=640px) |
| Capture time | 2026-12-19 (manifest generated 18:25:38Z) | Recaptured cells: `asset-form` (TASK-043), `categories` and `accounts` (TASK-044), and the nine authenticated shell cells (TASK-045) on 2026-12-19 with 0 page errors.

**Credentials:** The capture script reads credentials from `backend/.env` or `e2e/.env`; no usernames, passwords, cookies, tokens, or environment values are written into this folder.

**Dataset caveat:** The local database used for the capture contained the demo seed plus E2E/load-test residue (observed 10,192 assets, 62 categories including `E2E ...` categories, and 70 accounts including guard-test accounts). The prototype renders its small in-page demo fixture. Counts, table rows, truncation, English/Arabic names, newest-first ordering, and dashboard values therefore differ between the app and prototype and are data artifacts, not visual gaps. The manifest's `environment.dataset` field records the documented seed profile; this caveat records the actual local state observed during the run.

## Matrix and capture

- **Cells:** 11 cells covering all eight approved screens, with role variants where content differs:
  `sign-in`, `dashboard-admin`, `dashboard-viewer`, `asset-registry-admin`, `asset-registry-viewer`, `asset-form`, `interactive-map-admin`, `interactive-map-viewer`, `categories`, `accounts`, `not-authorized`.
- **Screenshots:** 11 cells x 2 locales x 3 viewports = 66 app screenshots + 66 prototype screenshots = 132 PNG files.
- **Manifest:** [capture-manifest.json](capture-manifest.json) has 132 entries, each with cell, locale, viewport, site, route, screenshot path, and `errors`. **0 entries have page errors.**
- **Comparison sheets:** 22 side-by-side PNGs under [comparison/](comparison/) (one per cell x locale) showing prototype (left) and app (right) for desktop, compact, and mobile stacked vertically.
- **Scripts:**
  - [capture-visual-parity.mjs](../../../../e2e/visual/capture-visual-parity.mjs)
  - [build-comparison-sheets.mjs](../../../../e2e/visual/build-comparison-sheets.mjs)

Reproduce from the repository root with the local stack running:

```powershell
node e2e/visual/capture-visual-parity.mjs
node e2e/visual/build-comparison-sheets.mjs
```

Optional filters: `VISUAL_FILTER` (cell key substring), `VISUAL_LOCALE` (`ar` | `en` | `all`), `VISUAL_OUTPUT_DIR`, `E2E_APP_URL`, and `VISUAL_SITE` (`app` | `prototype`).

## Files

| Path | Contents |
|---|---|
| [capture-manifest.json](capture-manifest.json) | Capture run metadata, 11-cell matrix definition, and 132 screenshot entries with error lists |
| [findings.json](findings.json) | Structured findings F-01 to F-03, accepted/intentional differences A-01 to A-06, and cell results |
| `screenshots/app/<cell>/<locale>/<viewport>.png` | 66 app screenshots |
| `screenshots/prototype/<cell>/<locale>/<viewport>.png` | 66 prototype reference screenshots |
| `comparison/<cell>__<locale>.png` | 22 comparison sheets (desktop, compact, mobile rows) |

## Review method and exclusions

Every comparison sheet was reviewed visually, with full-resolution crops inspected where text or icons were small. Layout, ordering, colors, typography, spacing, components, states, RTL/LTR direction, and responsive behavior were compared against the prototype.

Excluded from both comparison and implementation per [components.md](../../../../SDD/design-system/components.md) and [ANSWERS-2026-12-18-visual-parity.md](../../../../SDD/open-questions/ANSWERS-2026-12-18-visual-parity.md):

- Demo-only prototype elements: role switcher, demo login buttons/credentials/error trigger, demo loading/error controls, brand/shell/sidebar footers, `demo-note` alert, demo toasts (including GPS demo toast), algorithm demo map hint, and illustrative SVG map.
- Intentional/approved differences: real Leaflet map with OSM tiles and GPS; PRD product copy wins over shorter demo labels; `home_scope` chips and viewer read-only alerts are product copy; TASK-034 marker/cluster text glyphs and visually hidden legend heading; TASK-032 create-account dialog has no status select; TASK-030 shell copy and separate logout button; TASK-031 not-authorized heading level.

## Findings routed to follow-up tasks

| ID | Severity | Screen(s) | Locale / viewport | Prototype | App | Route |
|---|---|---|---|---|---|---|
| F-01 | Medium | Asset form (create mode) | `ar`, `en` / desktop, compact, mobile | Registration date read-only input shows the hint text (`Automatic, Gregorian date in Riyadh time` / `??????? ????? ?????? ?????? ??????`) | Now displays the localized hint text in the read-only box (recaptured 2026-12-19, 0 page errors) | Resolved by [TASK-043](../../../../SDD/tasks/TASK-043-asset-form-registration-date-hint.md) (Done) |
| F-02 | Low | Categories, Accounts | `ar`, `en` / mobile 390px | `.page-head` wraps the Add action onto its own row below the title and subtitle | Now wraps the Add action onto its own row below the title and subtitle (recaptured 2026-12-19, 0 page errors) | Resolved by [TASK-044](../../../../SDD/tasks/TASK-044-mobile-page-header-action-wrap.md) (Done) |
| F-03 | Low | All authenticated shell screens (9 cells) | `ar`, `en` / mobile 390px | Whole `.user-chip` is hidden at <=640px (brand + language switch + logout only) | Now the whole chip is hidden at <=640px (recaptured 2026-12-19, 0 page errors) | Resolved by [TASK-045](../../../../SDD/tasks/TASK-045-mobile-topbar-user-chip.md) (Done) |

Evidence paths and full reproduction details for each finding are in [findings.json](findings.json).

## Accepted and intentional differences (not new gaps)

| ID | Difference | Basis |
|---|---|---|
| A-01 | Not-authorized "403" code is `color.secondary.600` (#36566F) instead of the prototype's `color.secondary.200` (#B0C0D0) | Already routed and fixed as an accessibility deviation in [TASK-040](../../../../SDD/tasks/TASK-040-fix-not-authorized-contrast.md) (written owner answer 2026-12-19 in [ANSWERS-2026-12-19-task-039-040.md](../../../../SDD/open-questions/ANSWERS-2026-12-19-task-039-040.md)); TASK-040's follow-up to sync the design-system notes remains pending |
| A-02 | Language switch uses Lucide `Languages` instead of a globe glyph | [iconography.md](../../../../SDD/design-system/iconography.md) maps prototype `globe` to Lucide `languages` / `globe` |
| A-03 | Categories navigation uses Lucide `Tags` instead of `layers` | [iconography.md](../../../../SDD/design-system/iconography.md) maps prototype `layers` to Lucide `layers` / `tags` |
| A-04 | Create-mode asset number shows `-` instead of the sample `AST-000000` | DS-040's written ambiguity resolution names only the create-mode registration-date hint; asset-number help text already matches; the owner's written Q4 option A answer on 2026-12-19 keeps `-` plus helper text, so TASK-043 covers only the registration-date field |
| A-05 | Counts, rows, truncation, names, and ordering differ from the prototype fixture | Local dataset includes E2E/load-test residue as recorded above |
| A-06 | Demo-only and other approved differences | Excluded per [components.md](../../../../SDD/design-system/components.md), [ANSWERS-2026-12-18-visual-parity.md](../../../../SDD/open-questions/ANSWERS-2026-12-18-visual-parity.md), and prior parity task records (TASK-030, TASK-031, TASK-032, TASK-034) |

## Cell results

| Cell | Screen | Arabic (`ar`) | English (`en`) |
|---|---|---|---|
| `sign-in` | Sign in | Pass | Pass |
| `dashboard-admin` | Dashboard home (System Admin) | Pass | Pass |
| `dashboard-viewer` | Dashboard home (Viewer) | Pass | Pass |
| `asset-registry-admin` | Asset registry list (System Admin) | Pass | Pass |
| `asset-registry-viewer` | Asset registry list (Viewer) | Pass | Pass |
| `asset-form` | Asset form (create mode) | Pass | Pass |
| `interactive-map-admin` | Interactive map (System Admin) | Pass | Pass |
| `interactive-map-viewer` | Interactive map (Viewer) | Pass | Pass |
| `categories` | Categories (System Admin) | Pass | Pass |
| `accounts` | Accounts (System Admin) | Pass | Pass |
| `not-authorized` | Not-authorized (Viewer opening admin route) | Pass with accepted deviation A-01 | Pass with accepted deviation A-01 |

**Screenshot-level summary:** 66 app screenshots = 66 clean + 0 with findings; all findings F-01, F-02, and F-03 are resolved. The `asset-form` cell (12 screenshots), `categories` and `accounts` cells (24 screenshots), and the nine authenticated shell cells (108 screenshots: prototype + app, 2 locales x 3 viewports) were recaptured on 2026-12-19 with 0 page errors, and the corresponding comparison sheets were regenerated. All 66 prototype screenshots are reference captures; 132 manifest entries with 0 page errors.

## Conclusion

All eight screens were captured and compared in both locales and all three widths and match the approved prototype under DS-040 apart from the recorded accepted differences. On 2026-12-19 the technical owner answered each Q1 in writing (option A) in [ANSWERS-2026-12-19-visual-parity-follow-ups.md](../../../../SDD/open-questions/ANSWERS-2026-12-19-visual-parity-follow-ups.md). [TASK-043](../../../../SDD/tasks/TASK-043-asset-form-registration-date-hint.md) was implemented, verified, and recaptured the `asset-form` cell; [TASK-044](../../../../SDD/tasks/TASK-044-mobile-page-header-action-wrap.md) was implemented, verified, and recaptured the `categories` and `accounts` cells; [TASK-045](../../../../SDD/tasks/TASK-045-mobile-topbar-user-chip.md) was implemented, verified, and recaptured the nine authenticated shell cells; all three are `Done`; TASK-035 itself did not fix application code or edit specs.