# PRD-005: Responsive web access

- **Status:** Approved
- **Date:** 2026-12-15
- **Updated:** 2026-12-16 (supported browsers recorded in [PRD-041](PRD-041-supported-browsers.md); performance in [PRD-040](PRD-040-performance-and-capacity-targets.md))
- **Baseline:** v2 (current decision; the archived v1 record is historical)
- **Feature:** None (project-wide)
- **Related:** [PRD-004](PRD-004-arabic-first-language-and-switching.md), [PRD-040](PRD-040-performance-and-capacity-targets.md), [PRD-041](PRD-041-supported-browsers.md)

## Context
The business requires a web application usable on desktop and mobile devices. The core flows must remain usable on a phone in the field and on a desktop in the office.

## Options offered and your choice
Provided by the user in the business description; no options were offered.

## Decision
GeoWathiq is a web application accessible through a browser on desktop computers and mobile phones. The core flows — sign-in, viewing and searching assets, viewing the map, viewing the dashboard, and the administrative management actions permitted by the user's role — are usable on both desktop and mobile screen sizes.

## Consequences
- The interface must adapt to small screens without removing core functions.
- The application is browser-based; no native mobile application is required in the current scope.
- The supported browsers are the current stable versions of Chrome, Edge, Firefox, and Safari (see [PRD-041](PRD-041-supported-browsers.md)); the accessibility target remains an Engineering Planning decision.
- Page-load and search/filter performance targets are defined in [PRD-040](PRD-040-performance-and-capacity-targets.md).

## Acceptance criteria
- **Given** a desktop browser, **When** a permitted user signs in and uses the asset list, map, and dashboard, **Then** the flows work without horizontal scrolling of the page.
- **Given** a mobile browser, **When** a permitted user signs in and uses the asset list, map, and dashboard, **Then** the flows work and controls remain reachable.
- **Given** a System Admin on a mobile browser, **When** they create or edit an asset, **Then** the form is usable and can be submitted.
- **Given** a Viewer on a mobile browser, **When** they search assets or open the map, **Then** the read-only flows work.
