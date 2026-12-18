# TASK-018: Build the embedded asset location picker with GPS shortcut, KSA boundary validation, and non-blocking nearby warning

- **Status:** Blocked
- **Date:** 2026-12-18
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Build
- **Depends on:** [TASK-003](TASK-003-frontend-platform-foundation.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md), [TASK-011](TASK-011-categories-backend.md), [TASK-013](TASK-013-assets-core-backend.md), [TASK-014](TASK-014-nearby-warning-backend.md)
- **Blocked by:** Dependencies not Done: [TASK-003](TASK-003-frontend-platform-foundation.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md), [TASK-011](TASK-011-categories-backend.md), [TASK-013](TASK-013-assets-core-backend.md), [TASK-014](TASK-014-nearby-warning-backend.md); clear when each listed dependency is `Done` (see [tasks/README.md ?6](README.md#6-execution-gate)).
- **Sources:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-013](../prds/PRD-013-asset-core-data-fields.md), [PRD-014](../prds/PRD-014-asset-statuses.md), [PRD-021](../prds/PRD-021-asset-location-requirement.md), [PRD-033](../prds/PRD-033-map-location-capture.md), [PRD-034](../prds/PRD-034-nearby-asset-duplicate-warning.md), [PRD-038](../prds/PRD-038-asset-status-assignment-and-changes.md), [PRD-040](../prds/PRD-040-performance-and-capacity-targets.md), [PRD-041](../prds/PRD-041-supported-browsers.md), [PRD-042](../prds/PRD-042-date-display-and-timezone.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [TDR-002](../tdrs/TDR-002-react-vite-spa.md), [TDR-003](../tdrs/TDR-003-tailwind-v4.md), [TDR-004](../tdrs/TDR-004-shadcn-ui.md), [TDR-005](../tdrs/TDR-005-zustand.md), [TDR-006](../tdrs/TDR-006-tanstack-query.md), [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [TDR-015](../tdrs/TDR-015-leaflet-openstreetmap.md), [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [TDR-021](../tdrs/TDR-021-lint-format-eslint-prettier.md), [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md), [ARCH-004](../ARCHITECTURE.md#arch-004), [ARCH-006](../ARCHITECTURE.md#arch-006), [ARCH-008](../ARCHITECTURE.md#arch-008), [ARCH-016](../ARCHITECTURE.md#arch-016), [ARCH-020](../ARCHITECTURE.md#arch-020), [ARCH-022](../ARCHITECTURE.md#arch-022), [ARCH-023](../ARCHITECTURE.md#arch-023), [ARCH-025](../ARCHITECTURE.md#arch-025), [ARCH-027](../ARCHITECTURE.md#arch-027), [ARCH-028](../ARCHITECTURE.md#arch-028), [ARCH-030](../ARCHITECTURE.md#arch-030), [ARCH-038](../ARCHITECTURE.md#arch-038), [ARCH-042](../ARCHITECTURE.md#arch-042), [ARCH-043](../ARCHITECTURE.md#arch-043), [DS-010](../design-system/README.md#ds-010), [DS-012](../design-system/README.md#ds-012), [DS-017](../design-system/README.md#ds-017), [DS-018](../design-system/README.md#ds-018), [DS-023](../design-system/README.md#ds-023), [DS-026](../design-system/README.md#ds-026), [DS-027](../design-system/README.md#ds-027), [DS-028](../design-system/README.md#ds-028), [DS-032](../design-system/README.md#ds-032), [DS-035](../design-system/README.md#ds-035), [DS-036](../design-system/README.md#ds-036), [DS-038](../design-system/README.md#ds-038), [DS-040](../design-system/README.md#ds-040)
- **Touches:** frontend/src/features/assets/components/location, frontend/src/features/assets/api/nearby-assets.ts, frontend/src/shared/i18n/locales/ar/assets-location.json, frontend/src/shared/i18n/locales/en/assets-location.json
- **Thread:** None
- **Issue:** [#124](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/124)

## What

Create the embedded location picker component that captures a point on an interactive map or via synchronized coordinate inputs and optional device GPS, validates it inside Saudi Arabia, and shows a non-blocking nearby same-category asset warning.

**Out of scope:** Asset form fields and submit logic ([TASK-016](TASK-016-asset-form-frontend.md)), the backend proximity query ([TASK-014](TASK-014-nearby-warning-backend.md)), the full map page ([TASK-019](TASK-019-map-page-filters-details.md)), and address search or reverse geocoding (out of scope).

## Why

[PRD-021](../prds/PRD-021-asset-location-requirement.md) and [PRD-033](../prds/PRD-033-map-location-capture.md) require location capture via an embedded map picker or device location without address search; [PRD-034](../prds/PRD-034-nearby-asset-duplicate-warning.md) requires a non-blocking nearby warning for same-category non-deleted assets within 10 metres, excluding the asset being edited; [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md) and [ARCH-043](../ARCHITECTURE.md#arch-043) require shared boundary validation and server-authoritative proximity.

## How

1. Create `LocationPicker` under `frontend/src/features/assets/components/location/` using Leaflet via `react-leaflet` with a draggable pin, click-to-place, and an initial view of Saudi Arabia or the existing asset point; expose `value`/`onChange` with full-precision finite latitude and longitude numbers and never perform address search or reverse geocoding.
2. Render accessible latitude and longitude numeric inputs synchronized with the pin (typing valid coordinates moves the pin; clicking or dragging updates inputs), validate both fields against the shared KSA boundary and finite-number checks from [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md), and show localized `LOCATION_REQUIRED` or `LOCATION_OUTSIDE_KSA` messages.
3. Add an optional 'Use current location' button calling `navigator.geolocation.getCurrentPosition`; on success fill and validate coordinates, on denial, unavailable, or timeout show a localized non-blocking notice while leaving manual pin and coordinate entry usable, never auto-saving.
4. Implement `frontend/src/features/assets/api/nearby-assets.ts` with a debounced TanStack Query hook calling `GET /api/v1/assets/nearby` for valid coordinates and a selected category, passing `excludeAssetId` in edit mode and refetching when coordinates or category change; ignore responses from stale queries and treat request failures as a non-blocking notice.
5. Implement `NearbyWarning` to display returned same-category assets with asset number, name, and distance in metres, show a clear no-nearby-assets state when empty, and never disable or gate the form save action; add localized Arabic/English strings plus Vitest/RTL tests for pin/input synchronization, inside/outside KSA boundary messages, GPS success and denial, edit-mode exclusion parameter, debounce and stale requests, warning display, and save independence.
6. Apply [DS-040](../design-system/README.md#ds-040) visual parity to the picker and nearby warning against the approved prototype's Asset form screen (excluding demo-only elements): `.map-picker` 230px canvas background, `.picker-hint` overlay, primary-700 pin marker, `.coord-grid`/`.coord-box` readout styling and GPS shortcut button, and the warning card alert; the real Leaflet map and GPS replace the prototype demo and demo toast, and the demo-only notes are excluded.

## Acceptance criteria

- **Given** the picker is displayed, **When** the user clicks the map or drags the pin to a point inside Saudi Arabia, **Then** the latitude and longitude inputs update with finite coordinates and the component emits the new value.
- **Given** the user types valid latitude and longitude values, **When** both are inside the KSA boundary, **Then** the pin moves to that point; **When** a coordinate is outside the polygon or non-finite, **Then** a localized location error shows and no valid change is emitted.
- **Given** the location is empty and the form requires it, **When** validation runs, **Then** the localized required-location error is shown and saving is blocked by normal validation.
- **Given** device geolocation resolves within KSA, **When** 'Use current location' is clicked, **Then** the pin and inputs update; **Given** permission is denied or geolocation fails, **Then** a localized notice appears and manual placement remains usable.
- **Given** valid coordinates and a selected category in edit mode, **When** the nearby check runs, **Then** it requests `/api/v1/assets/nearby` with those coordinates, category id, and the current asset id as `excludeAssetId`; **Given** coordinates or category change, **Then** a debounced new request replaces stale results.
- **Given** nearby assets are returned, **When** displayed, **Then** each shows asset number, name, and distance in metres and the form save button remains enabled; **Given** the nearby request fails, **Then** a non-blocking notice appears and saving is still governed only by normal validation.
- **Given** the location picker in Arabic RTL mode, **When** rendered, **Then** the map canvas stays unmirrored while labels and inputs follow RTL/LTR localization; **When** compared to the approved prototype under [DS-040](../design-system/README.md#ds-040), **Then** picker hint, pin, coordinate boxes, GPS shortcut, and nearby warning card match the prototype's layout, ordering, colors, and components excluding demo-only elements.
- **Given** the picker code, **When** type-check, lint, build, and Vitest tests run, **Then** all pass.

## Blockers

- Dependencies not Done: [TASK-003](TASK-003-frontend-platform-foundation.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md), [TASK-011](TASK-011-categories-backend.md), [TASK-013](TASK-013-assets-core-backend.md), [TASK-014](TASK-014-nearby-warning-backend.md); each must become `Done` before this task can start (see [tasks/README.md ?6](README.md#6-execution-gate)).

## Open questions

None

## Planning decisions

**Q1:** Should TASK-018 be executed as planned in the approved Engineering Planning package?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned using the approved Engineering Planning package, stack, and scope | ✅ | ✅ |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen ([owner answer](../open-questions/ANSWERS-2026-12-17-tasks.md), 2026-12-17).

## Spec changes

None
