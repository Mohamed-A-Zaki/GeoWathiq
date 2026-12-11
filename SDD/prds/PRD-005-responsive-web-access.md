# PRD-005: Responsive web access

- **Status:** Approved
- **Date:** 2026-12-11
- **Feature:** None (project-wide)
- **Related:** [PRD-004](PRD-004-arabic-first-language-and-switching.md)

## Context
GeoWathiq is a web application used by field and office users in Saudi Arabia. Users need to access it from desktop computers and mobile phones through a browser.

## Options offered and your choice
Provided by the user in the business description; no options were offered.

## Decision
GeoWathiq is a web application accessible through a browser on desktop computers and mobile phones. Core user flows (sign in, view/search assets, view map, view dashboard per role, and admin management actions) are usable on both desktop and mobile screen sizes.

## Consequences
- No native mobile application is required.
- UI layouts must adapt to small and large screens (detailed in the design system).
- Map and data-heavy views must remain usable on mobile.

## Acceptance criteria
- **Given** a user on a desktop browser, **When** they use a core flow, **Then** the flow is usable and content is readable without horizontal page scrolling.
- **Given** a user on a mobile phone browser, **When** they use a core flow, **Then** the flow is usable and content is readable without horizontal page scrolling.
- **Given** a user on either device, **When** they switch language/direction per [PRD-004](PRD-004-arabic-first-language-and-switching.md), **Then** the responsive layout remains usable.
