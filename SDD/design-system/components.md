# Components

Specifications for the components the product needs, built on **shadcn/ui** ([TDR-004](../tdrs/TDR-004-shadcn-ui.md)) and **Tailwind v4** ([TDR-003](../tdrs/TDR-003-tailwind-v4.md)). All values come from [tokens.md](tokens.md). Extend the existing v1 primitives before building new ones.

Foundational for every screen: Button, Icon button, Input, Textarea, Select, Checkbox, Form field, Badge, Alert, Table, Card, Chart, Dialog, Sheet, Toast, Tooltip, Skeleton, Empty state, Pagination, Sortable header.

---

## Button

- **Library:** shadcn `Button`.
- **Variants:** `primary` (default), `secondary` (outline), `ghost`, `destructive`.
- **Sizes:** `sm` (`button.height.sm` 32px), `md` (`button.height.md` 40px); touch devices enlarge hit area to `layout.touch.target.min` 44px.
- **States:** default, hover, active, focus-visible (`color.focus.ring` + `focus.offset`), disabled, loading (spinner plus stable label).
- **Tokens:** `button.*`.
- **Icons:** Save uses leading `check`; destructive confirm uses leading `trash-2`; labels always remain ([DS-027](README.md#ds-027)).
- **RTL:** leading icon sits on the inline-start side automatically; no manual flip.
- **A11y:** real `<button>`; visible focus; `aria-busy` while loading; localized label.

## Icon button

- **Library:** shadcn `Button` with `size="icon"`.
- **Use:** header menu, dialog close, back control, map zoom controls, pagination arrows where labeled.
- **A11y:** mandatory localized `aria-label`; tooltip is additional, never the only label.
- **RTL:** directional icons mirror; direction-neutral icons do not.

## Input, Textarea, and character counter

- **Library:** shadcn `Input`, `Textarea`.
- **States:** default, focus (`input.border.focus` + focus ring), invalid (`color.status.out.fg` border + message), disabled, read-only.
- **Limits (proposed per [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md)):** username 3–50 (`A-Z a-z 0-9 . _ -`), full name 1–100, password 8–128, category Arabic/English name 1–100, category description 0–500, asset name 1–100, asset notes 0–1000. Fields with a limit show a subtle remaining/total counter near the limit and always enforce `maxLength`; the backend remains authoritative.
- **A11y:** always paired with a visible `<label>`; placeholders are hints; errors use `aria-describedby` and `aria-invalid`.
- **RTL:** inputs inherit page direction and never force `dir="ltr"`; username and English name remain logical text of the page direction ([DS-023](README.md#ds-023), [DS-031](README.md#ds-031)).

## Form field

- **Library:** shadcn `Form` (`react-hook-form`) + `Label`.
- **Parts:** label (required marker), control, help text (`color.text.muted`), error text (`color.status.out.fg`).
- **States:** default, focused, invalid, disabled.
- **A11y:** label `for`/`id`; required and error announced; error text adjacent to the field.

## Select and Combobox

- **Library:** shadcn `Select`; combobox pattern for category selection if the list grows.
- **States:** default, open, focus, disabled, invalid.
- **Tokens:** `input.*`, `color.surface.raised`, `z.dropdown`, `shadow.md`.
- **RTL:** opens aligned to inline-start; chevron flips; menu width at least trigger width.

## Checkbox and Switch

- **Library:** shadcn `Checkbox`, `Switch`.
- **Use:** Checkbox for multi-select filters and “enable account”; Switch only for immediate on/off settings.
- **A11y:** hit area at least 44px on touch; label clickable.

## Badge (status)

- **Variants:** `good`, `maintenance`, `out`, `info`, plus neutral `active`/`inactive` for account status.
- **Content:** status icon + localized status text; never color alone.
- **Tokens:** `badge.*`.
- **A11y:** text conveys meaning; color redundant.
- **RTL:** icon at inline-start.

## Alert (inline and nearby warning)

- **Library:** custom on shadcn `Alert`.
- **Variants:** `info`, `warning` (nearby-asset warning), `error` (form/server error).
- **Nearby warning:** shows the 10 m same-category matching asset numbers and names, explains that saving is still allowed, and includes a dismiss control; it never blocks saving ([PRD-034](../prds/PRD-034-nearby-asset-duplicate-warning.md)).
- **A11y:** `role="status"` for non-blocking warning; `role="alert"` for form errors.

## Table (data table)

- **Library:** shadcn `Table`; row rendering by TanStack Table is an implementation choice.
- **Density:** compact rows `table.row.height.compact` (32px); header `table.header.bg`; borders `table.border`.
- **Columns:** assets — asset number (mono), name, category (active language), status badge, registration date (`DD/MM/YYYY`), actions; accounts — full name, username, role, status badge, created date, actions; categories — Arabic name, English name, description, created date, actions.
- **States:** loading skeleton, default, hover, empty, error with retry.
- **A11y:** table semantics; sortable headers are buttons with `aria-sort`; row actions have localized names including row identity.
- **RTL:** logical column order; no cell forces direction.

## Pagination and sortable header ([DS-037](README.md#ds-037))

- **Pattern:** fixed 10 rows per page on assets, accounts, and categories; range line (“1–10 of 57”), numbered page buttons with ellipses for long page sets, previous/next buttons, and marked current page. No page-size selector.
- **Sorting:** activating a sortable header sorts ascending; activating the active header toggles direction; sort indicator uses arrow-up/arrow-down; changing sort returns to page 1.
- **Paging after delete:** if the current page is beyond the new last page, fetch/show the new last page.
- **Empty list:** empty state with no pagination controls.
- **A11y:** `nav aria-label`, `aria-current="page"`, disabled previous/next at bounds.
- **RTL:** previous sits at the reading-start side and arrow icons mirror.

## Card / KPI tile

- **Library:** shadcn `Card`.
- **Dashboard KPI:** four compact tiles in one row — Total assets, Good, Needs maintenance, Out of service — using `dashboard.kpi.padding` and `dashboard.kpi.value.font`; tiles share height and never stretch to fill a taller neighbor ([DS-029](README.md#ds-029)).
- **Quick-access cards:** Dashboard home shows links/cards to Assets, Map, and (for System Admins) Categories and Accounts; Viewers never see admin-only cards.
- **A11y:** label and value form one readable unit.

## Chart and breakdown ([DS-022](README.md#ds-022), [DS-028](README.md#ds-028))

- **Category breakdown:** shows every category including zero counts; a horizontal bar chart or stacked summary uses `color.chart.*` plus a full exact-count table. Long lists scroll inside the fixed-height breakdown card (`dashboard.breakdown.height` 360px) rather than hiding rows.
- **Status breakdown:** all three statuses, including zeros, using status tokens and exact counts.
- **Never hide zero-count categories or statuses.** Charts are supplementary; the exact table is always available to all users.
- **A11y:** chart has an accessible name and the table gives exact values.

## Dialog and mobile sheet

- **Library:** shadcn `Dialog`; sheet pattern below `md`.
- **Parts:** title (required), description (recommended), content, footer actions (cancel secondary, confirm primary or destructive).
- **Behavior:** opens centered on desktop, full-width sheet on mobile; focus trapped; Escape closes (except while submitting); focus returns to trigger.
- **Destructive confirm:** names the item and consequence; for asset soft delete states that it is hidden from lists/map/dashboard, retained, and not restorable in the current scope; confirm button uses destructive variant with `trash-2`.
- **Account dialogs ([DS-034](README.md#ds-034)):** create includes initial password; edit has no password field; reset password is a separate dialog with new-password field only.
- **Category dialogs ([DS-035](README.md#ds-035)):** Arabic name, English name, optional description.
- **Asset form ([DS-036](README.md#ds-036)):** main form page; delete confirmation dialog; nearby warning alert.

## Toast

- **Library:** shadcn `Sonner` or `Toast`.
- **Placement:** bottom-end, above content, `z.toast`; non-blocking.
- **Durations:** stays at least 5s for success; errors stay until dismissed or corrected.
- **A11y:** `role="status"` for success, `role="alert"` for errors; focusable dismiss action.

## Skeleton, Empty state, Error state ([DS-038](README.md#ds-038))

- **Skeleton:** neutral pulse blocks matching final layout for tables, cards, map panel, and dashboard; static under reduced motion.
- **Empty state:** icon, localized title, short explanation; for filtered lists a “clear filters/search” action; no pagination controls.
- **Error state:** inline alert with localized error and retry button; unauthorized (403) shows the not-authorized view.

## Map, markers, legend, and location picker

- **Library:** Leaflet with configurable tile URL ([TDR-015](../tdrs/TDR-015-leaflet-openstreetmap.md)).
- **Map page:** full-card map under shared filter bar; markers for all non-deleted assets, colored and glyphed by status ([DS-032](README.md#ds-032)); legend with three statuses; selecting a marker opens asset details panel (photo if present, asset number, name, category, status, registration date, notes, coordinates); empty-filter state overlays the map.
- **Location picker (asset form):** embedded map with a draggable pin; click/tap to place; optional “use my location” GPS shortcut; coordinates validated inside Saudi Arabia before save; address search is not provided; selecting a category and pin triggers the nearby check and shows the warning alert listing matching assets within 10 m.
- **A11y:** map region has `aria-label`; keyboard alternative fields for latitude/longitude are available in the form for precise entry; all essential actions (save/cancel) remain outside the map canvas.
- **RTL:** map container follows page direction like all content; no forced `dir=ltr` ([DS-031](README.md#ds-031)).

## Shared page header ([DS-026](README.md#ds-026))

- **Parts:** back icon-button (inline-start, on pages with a parent), title and optional subtitle, primary action (inline-end).
- **Icons:** back arrow mirrors in RTL; the back button has localized `aria-label`.
- **Behavior:** sticky within `<main>` optionally; never overlays dialogs.

## Language switch and account menu

- **Language switch:** single indicator showing the target language label in the target language, with the current language marked; switching immediately updates `<html lang dir>`, stored preference, and number/date formatting ([PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md)).
- **Account menu:** shows full name, role, username (no email), sign-out action; available in the header on all shell pages.

## Not-authorized view

- Shown when a Viewer opens an admin-only route or an API returns 403: icon, clear localized explanation, action back to dashboard home. Never reveals admin-only data.
