# PRD-073: Supported browsers

- **Status:** Approved
- **Date:** 2026-12-27
- **Feature:** None (project-wide)
- **Related:** [PRD-041](PRD-041-supported-browsers.md) (superseded), [PRD-005](PRD-005-responsive-web-access.md), [PRD-040](PRD-040-performance-and-capacity-targets.md) (superseded), [PRD-072](PRD-072-performance-and-capacity-targets.md), [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md)
- **Sources:** Owner written directive of 2026-12-27 recorded in [ANSWERS-2026-12-27-remove-all-testing.md](../open-questions/ANSWERS-2026-12-27-remove-all-testing.md)

## Context
GeoWathiq is a browser-based web application usable on desktop and mobile devices (see [PRD-005](PRD-005-responsive-web-access.md)). The owner confirmed on 2026-12-16 that the supported browsers are the current stable versions of Chrome, Edge, Firefox, and Safari. [PRD-041](PRD-041-supported-browsers.md) required automated cross-browser test coverage. On 2026-12-27 the owner directed that all testing be removed from the project end to end. The supported-browser commitment remains; only the automated browser-test requirement is removed.

## Options offered and your choice

The owner did not choose among agent-offered options; the written directive of 2026-12-27 fixed the outcome below. The table records that outcome against the available alternatives for traceability.

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Keep the current stable versions of Chrome, Edge, Firefox, and Safari as supported browsers; check core flows manually in the running app when a change affects them; keep no automated browser test suite | ✅ | ✅ |
| B | Narrow the supported browsers to one browser | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A is the recorded result of the owner's written directive of 2026-12-27 ([answers record](../open-questions/ANSWERS-2026-12-27-remove-all-testing.md)).

## Decision
The application supports the **current stable versions** of:

- **Google Chrome**
- **Microsoft Edge**
- **Mozilla Firefox**
- **Apple Safari**

The support applies to desktop and mobile versions where the named browser is available. The core flows — sign-in, asset list, search and filtering, map, dashboard, and the role-permitted management actions — work in these browsers. Older or unsupported browsers and browser-specific legacy modes are not a support requirement.

Browser compatibility is verified by manual smoke in the running application in the available supported browsers when a change affects browser behavior, layout, RTL, or core flows; the browser versions observed are recorded in the task record. Automated browser tests, Playwright/WebKit runners, and accessibility automation are not part of the project ([TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md)).

## Consequences
- Users may use the current stable versions of Chrome, Edge, Firefox, and Safari on desktop and mobile where available.
- The application remains a web application; no desktop or mobile native application is required (see [PRD-005](PRD-005-responsive-web-access.md)).
- Any change to the supported browser list needs a new recorded decision.
- Verification relies on manual browser checks where a supported browser is available; no automated cross-browser suite or evidence tree exists.

## Acceptance criteria
- **Given** the current stable version of Chrome, **When** a permitted user signs in and uses the asset list, search, map, and dashboard, **Then** the flows work.
- **Given** the current stable version of Edge, **When** a permitted user signs in and uses the asset list, search, map, and dashboard, **Then** the flows work.
- **Given** the current stable version of Firefox, **When** a permitted user signs in and uses the asset list, search, map, and dashboard, **Then** the flows work.
- **Given** the current stable version of Safari, **When** a permitted user signs in and uses the asset list, search, map, and dashboard, **Then** the flows work.
- **Given** a System Admin in a supported browser, **When** they create or edit an asset and a category, **Then** the management flows work.
- **Given** a supported browser on a mobile device, **When** a permitted user opens the asset list, map, and dashboard, **Then** the flows work (see [PRD-005](PRD-005-responsive-web-access.md)).
- **Given** any verification activity, **When** the repository and records are inspected, **Then** no automated browser test suite or browser-test runner is required or created.
