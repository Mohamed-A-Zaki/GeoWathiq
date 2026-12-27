# PRD-041: Supported browsers

- **Status:** Superseded by [PRD-073](PRD-073-supported-browsers.md)
- **Date:** 2026-12-15
- **Updated:** 2026-12-16 (owner direction D-03 recorded); 2026-12-27 superseded by [PRD-073](PRD-073-supported-browsers.md) (supported browsers kept, automated browser-test requirement removed)
- **Baseline:** v2 (superseded by [PRD-073](PRD-073-supported-browsers.md); kept for traceability)
- **Feature:** None (project-wide)
- **Related:** [PRD-005](PRD-005-responsive-web-access.md), [PRD-040](PRD-040-performance-and-capacity-targets.md)

## Context
GeoWathiq is a browser-based web application usable on desktop and mobile devices (see [PRD-005](PRD-005-responsive-web-access.md)). The owner confirmed on 2026-12-16 that the supported browsers are the current stable versions of Chrome, Edge, Firefox, and Safari.

## Options offered and your choice
Provided by the owner in the 2026-12-16 direction (D-03); no options were offered.

## Decision
The application supports the **current stable versions** of:

- **Google Chrome**
- **Microsoft Edge**
- **Mozilla Firefox**
- **Apple Safari**

The support applies to desktop and mobile versions where the named browser is available. The core flows — sign-in, asset list, search and filtering, map, dashboard, and the role-permitted management actions — work in these browsers. Older or unsupported browsers and browser-specific legacy modes are not a support requirement.

## Consequences
- Testing and acceptance cover the current stable versions of the four named browsers.
- The application remains a web application; no desktop or mobile native application is required (see [PRD-005](PRD-005-responsive-web-access.md)).
- Any change to the supported browser list needs a new recorded decision.
- Exact browser versions at the time of testing are recorded in the test documentation.

## Acceptance criteria
- **Given** the current stable version of Chrome, **When** a permitted user signs in and uses the asset list, search, map, and dashboard, **Then** the flows work.
- **Given** the current stable version of Edge, **When** a permitted user signs in and uses the asset list, search, map, and dashboard, **Then** the flows work.
- **Given** the current stable version of Firefox, **When** a permitted user signs in and uses the asset list, search, map, and dashboard, **Then** the flows work.
- **Given** the current stable version of Safari, **When** a permitted user signs in and uses the asset list, search, map, and dashboard, **Then** the flows work.
- **Given** a System Admin in each supported browser, **When** they create or edit an asset and a category, **Then** the management flows work.
- **Given** a supported browser on a mobile device, **When** a permitted user opens the asset list, map, and dashboard, **Then** the flows work (see [PRD-005](PRD-005-responsive-web-access.md)).
