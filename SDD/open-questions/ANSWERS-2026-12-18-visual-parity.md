# Owner answer — visual parity route — 2026-12-18

- **Status:** Recorded
- **Date:** 2026-12-18
- **Answered by:** Technical owner (project owner in the OpenCode session)
- **Channel:** Written choice answer in the OpenCode session
- **Related:** [Design system](../design-system/README.md), [Product Design](../product-design/README.md), [Tasks](../tasks/README.md), [Stage approvals](APPROVALS-2026-12-16.md), [Task planning answer](ANSWERS-2026-12-17-tasks.md)
- **Baseline:** v2 visual-parity planning after the 2026-12-16 stage approvals and the 2026-12-17 task answers ([ANSWERS-2026-12-17-tasks.md](ANSWERS-2026-12-17-tasks.md)); those records and the 2026-12-18 [TASK-028](../tasks/TASK-028-vite-dev-api-proxy.md) answer are unchanged.

> A recommendation is not a decision. The answer below is the owner's written choice for the visual parity route. It approves visual parity planning only; it does not start implementation, advance a feature stage, or approve any other pending choice.

## Question

Should the application UI be brought to visual parity with the approved HTML prototype, and if so by which route?

## Options offered and your choice

| # | Option | Your choice |
|---|---|---|
| A | Route A: record visual parity as [DS-040](../design-system/README.md#ds-040) against the approved HTML prototype, add parity tasks for the remaining screens, and a global Visual Check (Recommended) | ✅ |
| B | Keep the current design-system decisions without visual-parity tasks | |
| C | Not decided yet | |

**Recorded scope wording:** "الشكل والترتيب والألوان والـ Components فقط مع استثناء عناصر الديمو، صح؟"

**Outcome:** Option A chosen by the technical owner on 2026-12-18. The approved HTML prototype in [geo-wathiq-v2-prototype.html](../product-design/prototype/geo-wathiq-v2-prototype.html) becomes the binding visual reference for all eight screens except demo-only elements, recorded in [DS-040](../design-system/README.md#ds-040).

## Per-task Q1 mapping

The route A answer approves visual-parity planning and the [DS-040](../design-system/README.md#ds-040) decision; it does not answer any new task's own Q1 question. Each parity task's Q1 asks whether that task should be executed as planned, and each remains `Not decided yet` (recommended option A) until the technical owner answers it in writing.

| Task | Q1 question in the task file | Status of task Q1 |
|---|---|---|
| [TASK-029](../tasks/TASK-029-design-tokens-and-shared-primitives-visual-parity.md) | Should [TASK-029](../tasks/TASK-029-design-tokens-and-shared-primitives-visual-parity.md) be executed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040)? | Not decided yet; recommended option A |
| [TASK-030](../tasks/TASK-030-app-shell-visual-parity.md) | Should [TASK-030](../tasks/TASK-030-app-shell-visual-parity.md) be executed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040)? | Not decided yet; recommended option A |
| [TASK-031](../tasks/TASK-031-signin-and-not-authorized-visual-parity.md) | Should [TASK-031](../tasks/TASK-031-signin-and-not-authorized-visual-parity.md) be executed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040)? | Not decided yet; recommended option A |
| [TASK-032](../tasks/TASK-032-accounts-visual-parity.md) | Should [TASK-032](../tasks/TASK-032-accounts-visual-parity.md) be executed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040)? | Not decided yet; recommended option A |
| [TASK-033](../tasks/TASK-033-categories-visual-parity.md) | Should [TASK-033](../tasks/TASK-033-categories-visual-parity.md) be executed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040)? | Not decided yet; recommended option A |
| [TASK-034](../tasks/TASK-034-map-foundation-visual-parity.md) | Should [TASK-034](../tasks/TASK-034-map-foundation-visual-parity.md) be executed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040)? | Not decided yet; recommended option A |
| [TASK-035](../tasks/TASK-035-global-visual-check.md) | Should [TASK-035](../tasks/TASK-035-global-visual-check.md) be executed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040)? | Not decided yet; recommended option A |

## Recorded direction and limits

- The approved HTML prototype ([geo-wathiq-v2-prototype.html](../product-design/prototype/geo-wathiq-v2-prototype.html)) is the binding visual reference for all eight screens (Sign in, Dashboard home, Asset registry list, Asset form, Interactive map, Categories, Accounts, Not-authorized) in Arabic and English and at desktop and mobile widths. Demo-only elements are excluded.
- Product behavior, security, permissions, endpoints, validation, and product copy remain governed by the approved PRDs and TDRs; where a compact demo label differs from approved PRD copy, the PRD copy wins.
- [DS-040](../design-system/README.md#ds-040) records the visual-parity decision and aligns design-system token and component values to the prototype. [DS-011](../design-system/README.md#ds-011) (1.25 type scale on a 16px base) is superseded by [DS-040](../design-system/README.md#ds-040); all other design-system decisions remain Approved. [DS-039](../design-system/README.md#ds-039) remains Approved: its 44px touch hit areas and non-blocking toasts stay, and [DS-040](../design-system/README.md#ds-040) records the prototype's centered full-width mobile dialog with 16px gutters as the visual reference.
- [DS-040](../design-system/README.md#ds-040) ambiguity resolutions: retain invisible 44px touch hit areas; toasts stay at least 5 seconds (the prototype demo uses 2800ms); PRD copy wins over shorter demo labels; [DS-023](../design-system/README.md#ds-023) and [DS-031](../design-system/README.md#ds-031) direction rules replace prototype `dir="auto"`/`dir="ltr"`; real Leaflet map plus GPS replaces illustrative SVG map and GPS demo toast; unused `.map-filter-floating` is not required; pagination is hidden only when a list is empty and visible for non-empty lists; the create-mode registration-date field shows the prototype hint; `home_scope` chips and viewer alerts are product copy.
- New tasks [TASK-029](../tasks/TASK-029-design-tokens-and-shared-primitives-visual-parity.md) to [TASK-035](../tasks/TASK-035-global-visual-check.md) are `Blocked` until their own Q1 is answered in writing (each Q1 is `Not decided yet`, recommended option A) and their listed dependencies are `Done`. The route A answer records the planning route only; it does not approve any per-task Q1. Existing tasks [TASK-016](../tasks/TASK-016-asset-form-frontend.md), [TASK-018](../tasks/TASK-018-asset-location-picker-frontend.md), [TASK-019](../tasks/TASK-019-map-page-filters-details.md), [TASK-025](../tasks/TASK-025-asset-list-search-ui.md), and [TASK-027](../tasks/TASK-027-dashboard-home-frontend.md) receive [DS-040](../design-system/README.md#ds-040) sources and parity acceptance criteria while keeping their recorded 2026-12-17 Q1 answer and `Blocked` status. Done UI tasks [TASK-003](../tasks/TASK-003-frontend-platform-foundation.md), [TASK-006](../tasks/TASK-006-bilingual-app-shell-rtl.md), [TASK-007](../tasks/TASK-007-signin-and-route-guards-frontend.md), [TASK-017](../tasks/TASK-017-map-foundation-markers-clustering.md), [TASK-020](../tasks/TASK-020-accounts-administration-frontend.md), and [TASK-021](../tasks/TASK-021-categories-administration-frontend.md) are not reopened and stay `Done`.
- The four features remain `Planning`; no feature advances to `Building`, no task becomes `Ready` from this answer alone, and no application code is changed, committed, or pushed by this planning record.
