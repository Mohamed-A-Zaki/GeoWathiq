# TASK-033: Align the Categories administration screen and dialogs with the approved prototype under DS-040

- **Status:** Blocked
- **Date:** 2026-12-18
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Build
- **Depends on:** [TASK-021](TASK-021-categories-administration-frontend.md), [TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md), [TASK-030](TASK-030-app-shell-visual-parity.md)
- **Blocked by:** Q1 not approved: this task's Q1 is `Not decided yet` ([visual-parity answer](../open-questions/ANSWERS-2026-12-18-visual-parity.md)); dependencies not Done: [TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md), [TASK-030](TASK-030-app-shell-visual-parity.md); clear when the technical owner records a written Q1 answer and both dependencies are `Done`.
- **Sources:** [PRD-001](../prds/PRD-001-user-roles-and-permissions.md), [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-015](../prds/PRD-015-asset-category-management.md), [PRD-016](../prds/PRD-016-category-fields-and-uniqueness.md), [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [PRD-041](../prds/PRD-041-supported-browsers.md), [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md), [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md), [DS-001](../design-system/README.md#ds-001), [DS-002](../design-system/README.md#ds-002), [DS-004](../design-system/README.md#ds-004), [DS-005](../design-system/README.md#ds-005), [DS-008](../design-system/README.md#ds-008), [DS-010](../design-system/README.md#ds-010), [DS-012](../design-system/README.md#ds-012), [DS-017](../design-system/README.md#ds-017), [DS-018](../design-system/README.md#ds-018), [DS-023](../design-system/README.md#ds-023), [DS-024](../design-system/README.md#ds-024), [DS-026](../design-system/README.md#ds-026), [DS-027](../design-system/README.md#ds-027), [DS-031](../design-system/README.md#ds-031), [DS-035](../design-system/README.md#ds-035), [DS-037](../design-system/README.md#ds-037), [DS-038](../design-system/README.md#ds-038), [DS-039](../design-system/README.md#ds-039), [DS-040](../design-system/README.md#ds-040)
- **Touches:** frontend/src/features/categories, frontend/src/shared/i18n/locales/ar/categories.json, frontend/src/shared/i18n/locales/en/categories.json
- **Thread:** None
- **Issue:** [#139](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/139)

## What

Bring the Categories page (table, use-count badges, pagination, category dialog, delete blocked/confirm dialogs) to visual parity with the approved prototype under [DS-040](../design-system/README.md#ds-040) without changing category rules or API behavior.

**Out of scope:** Backend category endpoints and rules, token/primitive internals ([TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md)), shell layout ([TASK-030](TASK-030-app-shell-visual-parity.md)), and final cross-screen verification ([TASK-035](TASK-035-global-visual-check.md)).

## Why

[DS-040](../design-system/README.md#ds-040) makes the prototype's layout, ordering, colors, and components binding for all eight screens excluding demo-only elements. Categories combines a table, bilingual fields with counters, in-use badges, and blocked/confirm delete dialogs, so the whole screen and its dialogs must be aligned together.

## How

1. Restyle `CategoriesPage` to the prototype Categories screen: page header with title/subtitle and Add category action, card containing the table and pagination. Use prototype columns in order: Arabic name, English name, description, assets count (`.num` plus count badge: active/good styling for non-zero, neutral styling for zero or blocked as shown in prototype), created date `DD/MM/YYYY`, and edit/delete icon actions (delete disabled or allowed per in-use rule as in [TASK-021](TASK-021-categories-administration-frontend.md)).
2. Restyle pagination to the prototype `.pagination`/`.page-btn` styles, visible for every non-empty list and hidden only when empty; keep 10-row page size, range line, numbered pages with ellipses, and previous/next logical order.
3. Restyle the Category create/edit dialog to the shared 460px modal shell: Arabic name field (required, `0/100` counter, help text), English name field (required, `0/100` counter, help text), optional description textarea (`0/500` counter, help text), per-language duplicate and limit errors, general error alert, cancel and save buttons; ensure no forced input direction (`dir="ltr"`/`dir="auto"` removed if present) and no hard-coded LTR for English name.
4. Restyle the Delete category dialog to show the prototype warning alert with the in-use asset count and blocked state when the category has assets (delete action unavailable), or the danger confirmation with item name and consequences when unused; keep soft-delete/category retention copy per PRDs and 44px touch hit areas.
5. Keep product copy in both languages and preserve existing mutation invalidation, validation, and error mapping behavior; do not add a demo-only note or demo state control.
6. Update CategoriesPage, CategoryDialog, and DeleteCategoryDialog tests for prototype table columns/styles, count badges, pagination visibility, field counters, blocked/confirm delete dialog states, and direction behavior; run frontend typecheck, lint, format:check, tests, and build.

## Acceptance criteria

- **Given** a System Admin opens the Categories page in Arabic and English, **When** compared with the approved prototype under [DS-040](../design-system/README.md#ds-040), **Then** the page header, table columns/order, description wrapping, use-count badges, edit/delete icon actions, and pagination match the prototype excluding demo-only elements.
- **Given** a non-empty categories list, **When** the table renders, **Then** the prototype-styled pagination shows range line, page buttons, and previous/next in reading direction; **Given** zero categories, **Then** the empty state shows and pagination is hidden.
- **Given** the Category create/edit dialog, **When** opened, **Then** it uses the 460px modal shell with the three fields in prototype order, required markers, `0/100`, `0/100`, `0/500` counters, help texts, per-language errors, and cancel/save actions.
- **Given** a category that is in use versus unused, **When** delete is requested, **Then** the blocked dialog shows the warning alert with the in-use count and no destructive confirm, or the confirmation shows the danger state and destructive delete action, matching the prototype.
- **Given** Arabic RTL and English LTR, **When** the Categories page and dialogs render, **Then** inputs and layout follow page direction with no forced `dir` attribute and no clipped controls at mobile widths.
- **Given** the categories frontend code, **When** typecheck, lint, format:check, tests, and build run, **Then** all pass.

## Blockers

- Q1 not approved: [ANSWERS-2026-12-18-visual-parity.md](../open-questions/ANSWERS-2026-12-18-visual-parity.md) records the visual-parity route only; this task's Q1 awaits the technical owner's written answer.
- Dependencies not Done: [TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md), [TASK-030](TASK-030-app-shell-visual-parity.md).

## Open questions

- Should [TASK-033](TASK-033-categories-visual-parity.md) be executed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040)? : recommended: option A (see Planning decisions)

## Planning decisions

**Q1:** Should [TASK-033](TASK-033-categories-visual-parity.md) be executed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040)?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040) | ✅ | |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | |

**Outcome:** Not approved: Not decided yet; recommended option A.

## Spec changes

None. [DS-040](../design-system/README.md#ds-040) and the aligned design-system files were recorded through the 2026-12-18 visual-parity answer ([ANSWERS-2026-12-18-visual-parity.md](../open-questions/ANSWERS-2026-12-18-visual-parity.md)).
