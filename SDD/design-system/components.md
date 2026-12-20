# Components

Specifications for the components the product needs, built on **shadcn/ui** ([TDR-004](../tdrs/TDR-004-shadcn-ui.md)) and **Tailwind v4** ([TDR-003](../tdrs/TDR-003-tailwind-v4.md)). All values come from [tokens.md](tokens.md) and are aligned to the approved HTML prototype under [DS-040](README.md#ds-040). Product behavior, security, permissions, validation, and product copy remain governed by the approved PRDs and TDRs; PRD copy wins where the prototype uses a shorter demo label.

Foundational for every screen: Button, Icon button, Input/Textarea/Select, Form field, Badge, Alert, Table, Card, Dialog, Toast, Skeleton, Empty state, Pagination, Sortable header, Filters.

**Demo-only elements excluded under [DS-040](README.md#ds-040):** role switcher in the topbar, demo login buttons and demo error trigger, demo loading/error controls, prefilled demo credentials, demo state controls, brand/shell/sidebar demo footers (`login-foot`, `shell-foot`, `sidebar-footer`), `demo-note` alert, `display` demo toasts (including the GPS demo toast), and the demo map hint. They are not implemented.

---

## Button

- **Library:** shadcn `Button`.
- **Variants:** `primary` (default), `secondary` (outline), `danger`/destructive, `ghost`.
- **Sizes:** default 36px high, padding `0 14px`, font 13px/500; `sm` 30px high, padding `0 10px`, font 12.5px. Radius 6px, border 1px, gap 7px between icon and label. Touch devices keep an invisible 44px hit area.
- **States:** default, hover, active, focus-visible, disabled (`opacity: .55`, no pointer events), loading (spinner plus stable label). Transition background/border 120ms ease-out.
- **Tokens:** primary bg `color.primary.600`, border `color.primary.600`, fg white, hover `color.primary.700`; secondary bg surface, border `color.secondary.200`, fg `color.secondary.700`, hover bg `color.neutral.50` and border `color.neutral.400`; danger bg `color.danger.700`, hover `#991B1B`, fg white; ghost bg transparent, fg `color.text.secondary`, hover `color.neutral.100`.
- **Icons:** Save uses leading `check`; destructive confirm uses leading `trash-2`; labels always remain ([DS-027](README.md#ds-027)).
- **RTL:** leading icon sits on the inline-start side automatically; no manual flip.
- **A11y:** real `<button>`; visible focus; `aria-busy` while loading; localized label.

## Icon button and back link

- **Icon button:** 34×34px, radius 6px, transparent with 1px transparent border, `color.text.secondary`, hover background `color.neutral.100` and `color.text.primary`. Used for topbar logout, row actions (edit/view/delete), dialog close, map details close. Mandatory localized `aria-label`; tooltip additional, never the only label. Every icon-only action in a table row shows the shared styled tooltip (below) containing that same localized label on hover and keyboard focus; native `title` attributes are not used as the tooltip. Disabled icon actions (for example the self account status toggle) still expose the reason as their accessible name/tooltip. 44px hit area on touch.
- **Tooltip:** shadcn/Radix `Tooltip` mounted once through a `TooltipProvider` in the app providers so every screen shares delay, RTL direction, and styling. Content uses `color.neutral.900` background, `color.neutral.0` text, 12px text, padding 6px 12px, radius `radius.md`, `shadow.md`, and an arrow; opens on hover and keyboard focus, closes on Escape; never contains interactive controls. RTL placement follows the active language ([DS-023](README.md#ds-023), [DS-031](README.md#ds-031)).
- **Back link (`.back-link`):** inline link above the page title with leading directional arrow (5px gap), muted 12.5px, margin-bottom 6px, hover `color.primary.700`; mirrors in RTL.

## Input, Textarea, Select, and character counter

- **Library:** shadcn `Input`, `Textarea`, `Select`.
- **Sizing:** input/select height 36px, padding 8px 10px, font 13.5px, radius 6px, 1px `color.border.default` on surface. Textarea min-height 82px, resizes vertically. Select chevron at inline-end.
- **States:** default; focus border `color.secondary.600` + `box-shadow: 0 0 0 3px rgba(54,86,111,.18)` with outline none; invalid border/message in `color.danger.700`; disabled and readonly background `color.neutral.100`, color `color.text.muted`, border `color.neutral.200`.
- **Input with icon (`.input-icon`):** relative wrapper, 18px icon absolutely positioned at inset-inline-start 10px, top 9px, color `color.neutral.500`; input padding-inline-start 34px.
- **Limits (per approved [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md)):** username 3–50 (`A-Z a-z 0-9 . _ -`), full name 1–100, password 8–128, category Arabic/English name 1–100, category description 0–500, asset name 1–100, asset notes 0–1000. Show a counter (`x / max`, 11px muted, text-end) below the field; over-limit turns `color.danger.700` weight 600; `maxLength` always enforced; backend remains authoritative.
- **A11y:** always paired with a visible `<label>` (12.5px/600 `color.text.secondary`, required marker `.req` in `color.danger.700`); placeholders are hints; help text 11.5px muted; error 11.5px `color.danger.700` with icon; errors use `aria-describedby` and `aria-invalid`.
- **RTL:** inputs inherit page direction; never force `dir="ltr"` ([DS-023](README.md#ds-023), [DS-031](README.md#ds-031)).

## Form field and form grid

- **Library:** shadcn `Form` (`react-hook-form`) + `Label`.
- **Parts:** field wrapper flex column gap 5px, margin-bottom 14px; label, control, help text, error text, optional counter.
- **Form grid (`.form-grid`):** two columns with 16px column gap; `.span2` spans both columns; one column at ≤640px.
- **States:** default, focused, invalid, disabled, read-only (create-mode registration-date shows the prototype hint value; edit mode read-only).
- **A11y:** label `for`/`id`; required and error announced; error text adjacent to the field.

## Badge (status, role, account, count)

- **Base:** inline-flex, gap 5px, padding 2px 8px, radius full, font 11.5px/600, line-height 1.7, border 1px.
- **Variants:** `good` (success-50/success-700, border `#C7EBD3`), `maintenance` (warning-50/warning-700, border `#F7DDA6`), `out` (danger-50/danger-700, border `#F6C6C6`), `neutral` (neutral-100/text-secondary, border neutral-200), `role` (secondary-50/secondary-700, border `#D3DEE8`), `roleAdmin` (secondary-700/secondary-700, white text) for System Admin, `active` = good, `inactive` (neutral-100/text-muted, border neutral-200). `.dot` 7px circle. Role badges distinguish roles per [DS-043](README.md#ds-043): System Admin uses the dark `roleAdmin` badge, Viewer and the self ("You") badge use the light `role` badge.
- **Content:** status icon/glyph + localized status text; never color alone. Category use-count shows the total asset records in the category including soft-deleted assets, per [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md), so it can exceed the visible non-deleted asset count; it shows the neutral `In use` badge when the count is greater than zero and the active/green `Unused` badge when the count is zero, following the approved prototype under [DS-040](README.md#ds-040) ([owner answer 2026-12-19](../open-questions/ANSWERS-2026-12-19-task-033.md), [owner answer 2026-12-20](../open-questions/ANSWERS-2026-12-20-category-asset-count.md)).
- **A11y:** text conveys meaning; color redundant. **RTL:** icon at inline-start.

## Alert (inline and nearby warning)

- **Base:** flex, align-start, gap 10px, padding 10px 12px, radius 6px, font 12.5px, border 1px, line-height 1.6; leading 16px icon with margin-top 1px.
- **Variants:** `danger` (danger-50, border `#F6C6C6`, fg danger-700) for form/server errors and delete consequences; `warning` (warning-50, border `#F7DDA6`, fg warning-700) for nearby-asset warning and blocked category delete; `info` (secondary-50, border `#D3DEE8`, fg secondary-700) for policy/explanation notes (never-logged note on accounts, viewer read-only map note, edit-mode password note, reset-password intro, category help); `success` (success-50, border `#C7EBD3`, fg success-700).
- **Nearby warning (`.nearby-warning`):** shows the 10 m same-category matching asset numbers and names, explains that saving is still allowed, and includes a dismiss control; it never blocks saving ([PRD-034](../prds/PRD-034-nearby-asset-duplicate-warning.md)).
- **A11y:** `role="status"` for non-blocking warning; `role="alert"` for form errors.

## Table (data table)

- **Library:** shadcn `Table`; row rendering by TanStack Table is an implementation choice. Wrap in `.table-wrap` with horizontal scroll.
- **Base:** `table.data`, width 100%, border-collapse, font 13px. Header `th` background `color.neutral.50`, color `color.text.secondary`, 600 12px, text-start, padding 10px 12px, border-bottom 1px `color.border.default`, nowrap. Cells padding 10px 12px, border-bottom `color.neutral.200`, vertical-align middle; last row no border; row hover background `color.neutral.50`. `.num` 12px muted, tabular-nums, nowrap. `.cell-main` 600 text; `.cell-sub` 11.5px muted. `.chip` inline-flex gap 4px, padding 1px 7px, radius 4px, 11.5px, bg neutral-100, text-secondary, border neutral-200. `.row-actions` inline-flex gap 4px.
- **Columns:**
  - Assets: asset number (`.num`/mono), name (`.cell-main` with category or optional photo/notes chips if present), category (active language), status badge, registration date (`DD/MM/YYYY`), actions (admin: edit icon-button + delete icon-button; viewer: view details icon-button). Rows are not clickable as a whole; row actions carry localized names including row identity.
  - Accounts: full name (with self badge), username, role badge, status badge (active/inactive), created date, actions (edit, reset password key button, enable/disable power toggle — disabled for the current user's own row).
  - Categories: Arabic name, English name, description (muted/wrapped), assets count (`.num` plus count badge), created date, actions (edit, delete).
- **States:** loading skeleton, default, hover, empty (with search icon and clear-filters action for filtered lists), error with retry.
- **Sortable header (`.th-sort`):** transparent inline-flex button, gap 4px, 600, hover `color.primary.700`, with sort icon; see Pagination section.
- **A11y:** table semantics; sortable headers are buttons with `aria-sort`; row actions localized. **RTL:** logical column order; no cell forces direction.

## Pagination and sortable header ([DS-037](README.md#ds-037))

- **Pattern:** fixed 10 rows per page on assets, accounts, and categories; range line (“1–10 of 57”), numbered page buttons with ellipses for long page sets, previous/next buttons, and marked current page. No page-size selector.
- **Styling:** `.pagination` flex, gap 10px, padding 10px 14px, border-top 1px `color.border.default`, flex-wrap, space-between. Range text 12px muted. `.pages` gap 4px. `.page-btn` min-width 30px, height 30px, padding 0 7px, radius 4px, 12.5px `color.text.secondary`, hover `color.neutral.100`; active background/border `color.primary.600`, white, 600.
- **Visibility:** pagination is hidden only when the list has no rows and is visible for every non-empty list (even a single page with range and page 1).
- **Sorting:** activating a sortable header sorts ascending; activating the active header toggles direction; changing sort returns to page 1.
- **Paging after delete:** if the current page is beyond the new last page, show the new last page.
- **A11y:** `nav aria-label`, `aria-current="page"`, disabled previous/next at bounds. **RTL:** previous sits at the reading-start side and arrow icons mirror.

## Filters

- **Layout (`.filters`):** flex, wrap, gap 10px, align-end, padding 12px 14px, border-bottom 1px `color.border.default`, background surface, inside the list card above the table.
- **Fields:** filter fields have margin 0; min-width 140px, flex 1; search field flex 2, min-width 210px, with leading search icon; date pickers min-width 132px, flex `0 1 150px`; buttons keep 36px height.
- **Contents:** asset filters — search, category select (all categories), status select (all statuses), registration-date from/to pickers, apply/reset actions; map filters — search, category, status, apply/reset.
- **Mobile ≤640px:** filters stack vertically full width; fields min-width 0.
- **A11y:** every filter has a visible label (or accessible name); reset clears to defaults; results announce count.

## Date picker ([DS-041](README.md#ds-041))

- **Library:** shared `DatePicker` built on shadcn/Radix `Popover`; the calendar grid is rendered in the shared component (no native browser date popup and no new date library).
- **Field:** looks like the shared Input: 36px high, radius 6px, 1px `color.border.default` on surface, 13.5px, with a leading `calendar` icon at inline-start and the selected date shown as `DD/MM/YYYY` (Western digits, Gregorian) per [PRD-042](../prds/PRD-042-date-display-and-timezone.md) and [DS-020](README.md#ds-020); empty value shows a localized placeholder. Invalid state uses the same border/message tokens as Input. Role `combobox`/button with visible label association, `aria-haspopup="dialog"`, expanded state, and a clear action inside the popover when a value is set.
- **Popover calendar:** surface, radius 8px, 1px border, `shadow.lg`, z-index above filters and the Map canvas; header shows the localized Gregorian month and year (Arabic month names in Arabic, English in English) with previous/next month buttons (directional icons mirror in RTL); weekday row starts on Sunday for Arabic and follows the active locale; day cells are 34px square, radius 6px, 13px, tabular-nums, today outlined, selected filled `color.primary.600` with white text, hover `color.neutral.100`, outside-month days muted; date cells are real buttons with full localized `aria-label` (`DD/MM/YYYY`), arrow-key roving focus, Home/End, PageUp/PageDown month changes, Enter/Space select, Escape closes and returns focus to the field.
- **Behavior:** selecting a day commits immediately and closes the popover; values are exchanged with callers as ISO `YYYY-MM-DD` while displayed as `DD/MM/YYYY`; existing From/To range validation (`from <= to`) and error text stay unchanged; RTL/LTR popover alignment follows the active language. Used for both registration-date filters (Asset registry list and Map) and available for reuse by other date fields that need the same contract.
- **A11y:** visible field label, localized month/weekday/day names, keyboard operability, visible focus ring (`DS-024`), 44px touch hit areas.

## Card, page header, and page layout

- **Card (`.card`):** surface, 1px `color.border.default`, radius 8px, `shadow.none`, overflow hidden. `.card-pad` 16px. `.card-head`: padding 14px 16px, border-bottom 1px `color.border.default`, flex align-center gap 10px; `h3` 14px/600; meta 12px muted (e.g., count or description); optional action button aligned end.
- **Page header (`.page-head`):** flex wrap, align-center/end, gap 16px, margin-bottom 18px; `h1` 22px/700, line-height 1.35; subtitle 13px muted, margin-top 3px, max-width 720px; `.page-actions` flex gap 8px wrap aligned end (cancel secondary + save primary on forms; create primary on lists). Shared header uses back link above title where a parent exists ([DS-026](README.md#ds-026)).
- **Quick actions on dashboard:** `.quick-grid` repeat(auto-fit, minmax(210px, 1fr)), gap 10px, margin-bottom 16px; `.quick-card` flex align-center gap 10px, padding 11px 12px, surface, 1px border, radius 6px, text-start, hover border `color.primary.600` and bg `color.primary.50`; `.quick-icon` 34px square radius 6px, bg primary-50, fg primary-700; title 13px/600; subtitle 11.5px muted.

## Dashboard cards ([DS-022](../tdrs/TDR-022-validation-and-input-limits.md), [DS-028](README.md#ds-028), [DS-029](README.md#ds-029))

- **Welcome header (`.welcome`):** flex, align-center, space-between, gap 16px, margin-bottom 16px, wrap; title 22px/700, subtitle 13px muted margin-top 2px; scope chip on the end (`home_scope`: eye icon + localized scope text, product copy).
- **KPI tiles (`.kpi-row`):** four compact tiles in one row (`grid-template-columns: repeat(4, 1fr)`, gap 12px, margin-bottom 16px; 2 columns at ≤980px): Total assets, Good, Needs maintenance, Out of service. `.kpi`: surface, 1px border, radius 8px, padding 14px 16px, border-top 3px accent — primary-600 for total, success-700 for good, warning-500 for maintenance, danger-500 for out. Label 12px muted with small icon dot/glyph (gap 6px); value 28px/700, line-height 1.25, margin-top 4px, tabular-nums; note 11px muted margin-top 2px. Tiles share height and never stretch due to a taller neighbor.
- **Breakdown grid (`.dash-grid`):** `1.25fr 1fr`, gap 14px, one column at ≤980px.
  - **Category breakdown:** card head with meta; scrollable `.cat-list` max-height 260px overflow-y auto; each `.bar-row` grid `1fr auto`, gap `4px 12px`, padding 9px 16px, border-bottom neutral-200; name 13px/500; count 13px/700 tabular; `.bar-track` spans both columns, height 6px, bg neutral-100, radius full; `.bar-fill` bg `color.primary.600` with width proportional to count. Shows every category including zero counts; the exact count is always readable as text.
  - **Status breakdown:** rows padding 11px 16px, border-bottom neutral-200, flex space-between gap 10px; left side gap 8px with status glyph/dot and label 13px/500; right count 13px/700 tabular. Shows all three statuses including zeros.
- **A11y:** chart/bar group has an accessible name; counts are present as text; zero rows are visible in DOM.

## Dialog

- **Library:** shadcn `Dialog`.
- **Shell:** `.modal-backdrop` fixed inset 0, background `rgba(15,27,42,.45)`, grid centered, padding 16px, z-index 90. `.modal` surface, radius 8px, `shadow.lg`, 1px border, width 100%, max-width 460px, max-height 90vh, overflow auto. `.modal-head` padding 16px 18px 10px, flex space-between, gap 10px; title `h3` 16px/700; close icon-button. `.modal-body` padding 4px 18px 14px. `.modal-foot` padding 12px 18px, border-top 1px, flex justify-end, gap 8px, bg neutral-50, bottom radius 8px. Footers stay inside the modal bounds in both directions; when a dialog uses zero inner padding on the content, the footer uses full-width layout without negative margins that overflow or clip on the inline-end side, and action buttons stay readable in RTL and LTR.
- **Behavior:** centered on desktop and on mobile it is the same centered full-width dialog with 16px gutters ([DS-040](README.md#ds-040) visual reference clarifying [DS-039](README.md#ds-039)); focus trapped; Escape closes (except while submitting); focus returns to trigger. 44px touch hit areas are retained.
- **Destructive confirm:** names the item and consequence; asset soft delete states it is hidden from lists/map/dashboard, retained, and not restorable in the current scope; confirm uses destructive variant with `trash-2`; shows a danger alert naming the asset. Category delete shows a warning alert with in-use count when blocked, or a destructive confirm when unused. Account actions include edit, reset-password, and enable/disable; the enable/disable action opens a confirmation dialog ([DS-042](README.md#ds-042)) naming the account and consequence — disabling blocks sign-in immediately and revokes current sessions with a destructive red confirm button, enabling restores sign-in with a primary confirm button, and both offer cancel; self toggle remains disabled.
- **Blocked category delete:** the warning alert shows the category name and the in-use asset count; the footer holds only the cancel button aligned to the reading end of the footer with the same button height and spacing as the confirm dialogs in both RTL and LTR.
- **Account dialogs ([DS-034](README.md#ds-034)):** create includes initial password; edit has no password field, shows edit info alert and self-edit warning; reset password is a separate dialog with new-password field only and info alert + name/username context. No forced input direction.
- **Category dialogs ([DS-035](README.md#ds-035)):** Arabic name (required, counter /100), English name (required, counter /100), optional description (counter /500), help texts, duplicate errors per language.
- **Asset form ([DS-036](README.md#ds-036)):** main form page, not a dialog; delete confirmation dialog; nearby warning alert.

## Toast

- **Library:** shadcn `Sonner` or `Toast`.
- **Styling:** fixed bottom 20px, inset-inline-end 20px; bg `color.neutral.900`, white text, padding 10px 14px with 34px reserved at the inline-end for the dismiss control, radius 6px, 13px, `shadow.lg`, z-index 120, flex gap 8px, max-width 380px; success bg `#115E3B`; error bg `#8E1B1B`. Non-blocking.
- **Dismiss control:** per [DS-044](README.md#ds-044), the close `X` button is always visible inside the toast bounds at the inline-end edge (8px inset, vertically centered), a 22px transparent circle with a white icon at 72% opacity, switching to a full-white icon on a translucent white `rgba(255,255,255,.16)` circular background with a visible focus ring on hover/focus; it never renders as a grey circle overlapping the toast edge.
- **Durations:** stays at least 5s for success (prototype demo 2800ms is not adopted); errors stay until dismissed or corrected. Pauses on hover/focus.
- **A11y:** `role="status"` for success, `role="alert"` for errors; focusable dismiss action with the localized accessible label.
- **Demo toasts excluded:** `display` demo toasts in the prototype (including GPS demo toast) are not product behavior.

## Skeleton, Empty state, Error state ([DS-038](README.md#ds-038))

- **Skeleton (`.skeleton`):** radius 4px, height 12px, background `linear-gradient(90deg, neutral-100 25%, neutral-50 37%, neutral-100 63%)`, background-size 400% 100%, animation `sh 1.2s infinite`; matches final layout for tables, cards, map panel, and dashboard; static under reduced motion.
- **Empty state (`.empty`):** padding 36px 20px, centered, muted; `.empty-icon` 44px circle, bg neutral-100, fg neutral-500, margin-bottom 10px; title strong 14px `color.text.primary`; explanation 12.5px muted max-width 340px; for filtered lists a clear-filters/search action; no pagination controls.
- **Error state:** inline alert with localized error and retry button; unauthorized (403) shows the not-authorized view.

## Map, markers, legend, details panel, and location picker

- **Library:** Leaflet with configurable tile URL ([TDR-015](../tdrs/TDR-015-leaflet-openstreetmap.md)); real Leaflet tile layer and GPS replace the prototype's illustrative SVG map and GPS demo toast.
- **Map page:** `.map-layout` grid `1fr 320px`, gap 14px, min-height 560px, one column at ≤980px. `.map-card` relative, bg `#EAF0F3`, 1px `color.border.default`, radius 8px, overflow hidden, min-height 540px (400px at ≤980px); `.map-view` absolute inset 0; map container isolates stacking context (`isolation: isolate`, z-index 0). `.map-overlay-top` absolute inset-inline 10px top 10px, flex space-between, gap 8px, z-index 5, pointer-events none, wrap; children re-enable pointer events. `.legend` flex gap 10px, wrap, bg `rgba(255,255,255,.94)`, 1px border, radius 6px, padding 6px 10px, 11.5px, `shadow.md`; `.legend-item` gap 5px, `color.text.secondary`; `.legend-dot` 9px circle, 1.5px white border, ring shadow. Scope/count chip in the overlay. `.map-attrib` real Leaflet attribution positioned bottom-end (inset-inline-end 8px, bottom 6px), bg `rgba(255,255,255,.88)`, 10.5px muted, padding 2px 6px, radius 4px, z-index 4; the demo hint is excluded. Empty-filter state overlays the map card (centered empty state with search icon and clear-filters action). Unused prototype `.map-filter-floating` is not required.
- **Markers ([DS-032](README.md#ds-032)):** self-contained `divIcon` 28×28px circle, 2px white border, `shadow.marker`, white glyph 11px/700, z-index 3 (within map context), 120ms transition, hover `scale(1.12)`; good bg success-700 glyph `✓`, maintenance bg warning-500 glyph `!`, out bg danger-500 glyph `×`; selected outline 3px `color.secondary.600` offset 2px. Clusters: min-width 40px, height 40px, padding 0 6px, radius full, 3px white border, bg primary-700, white 12px/800, z-index 5, `shadow.cluster`, hover `scale(1.08)`, expanded bg secondary-700, focus outline 3px secondary-600 offset 3px.
- **Details panel (`.map-details`):** flex column gap 10px, cards. Empty state with pin icon and localized select-a-marker text. Selected asset: header with title and close icon-button; `.detail-photo` height 140px, radius 6px, gradient `color.photo.placeholder.gradient` (or real photo), fg primary-700, 1px border; asset number/name; status badge; `.detail-list` definition list gap 8px, 12.5px: `dt` 11.5px muted, `dd` margin 0, 500; `.row` flex space-between gap 10px, border-bottom neutral-200, padding-bottom 7px; rows: category, registration date, coordinates, notes; viewer sees a read-only info alert (`viewer_readonly` product copy).
- **Location picker (asset form):** `.map-picker` relative, height 230px, bg `#EAF0F3`, 1px border, radius 6px, cursor crosshair; embedded Leaflet map with draggable pin; `.picker-hint` absolute inset-inline-start 8px top 8px, bg `rgba(255,255,255,.92)`, 1px border, radius 4px, 11px, padding 3px 7px, `color.text.secondary`, pointer-events none; `.pin-marker` translated (-50%,-100%), `color.primary.700`; optional "use my location" GPS shortcut button; `.coord-grid` 2 columns gap 10px margin-top 10px; `.coord-box` bg neutral-50, 1px border, radius 6px, padding 8px 10px, 12px muted with strong 13px tabular values; latitude/longitude keyboard-editable inputs validated inside Saudi Arabia before save; address search is not provided; selecting a category and pin triggers the nearby check and shows the warning alert listing matching assets within 10 m.
- **A11y:** map region has `aria-label`; keyboard coordinate fields are the alternative; save/cancel stay outside the map canvas. **RTL:** map container follows page direction like all content; no forced `dir=ltr` ([DS-031](README.md#ds-031)).

## Asset form-specific components

- **Layout (`.form-layout`):** `1.25fr .85fr`, gap 14px, align-start; one column at ≤980px. Main column: basic-info card, location card, media (photo + notes) card. Side column: nearby warning card, edit-mode info alert card.
- **Section title (`.section-title`):** 13px/600, margin-bottom 12px, flex align-center gap 7px with leading 18px icon.
- **Photo drop (`.photo-drop`):** dashed 1.5px `color.neutral.300`, radius 6px, padding 14px, centered, bg neutral-50, hover border primary-600 bg primary-50; camera/upload icon + localized label; accepts a single optional image (type/size per PRD/TDR), shows validation error inline.
- **Photo preview (`.photo-preview`):** flex align-center gap 10px, 1px border, radius 6px, padding 8px, bg neutral-50; `.photo-thumb` 52×52px, radius 4px, gradient placeholder or real thumbnail, fg primary-700; filename/details and remove action.
- **Location card:** section title, optional GPS shortcut button, picker with hint, coordinate inputs, coordinate readout boxes, invisible error text when outside KSA.
- **Nearby warning card (`تنبيه القرب` / Proximity warning):** card with warning/info alert listing matching asset numbers and names within 10 m; never blocks save.

## Asset details view page ([DS-045](README.md#ds-045))

- **Route and access:** `/assets/:id` is a read-only standalone page for both System Admin and Viewer ([PRD-049](../prds/PRD-049-standalone-asset-details-page.md)); the Viewer "View details" (Eye) action in `/assets` navigates here. `/assets/:id/edit` remains admin-only.
- **Layout (reuses `.form-layout` and `.card`):** `.page-head` with the shared back link to `/assets` above the title (`<asset number> - <asset name>`), subtitle with the registered date; no search input, no filters, no pagination, no clusters, and no save/cancel/delete/edit controls. Main column: basic information card, location card. Side column: status card, then the media card (photo and notes), keeping the desktop columns balanced; one column at ≤980px ([layout answer](../open-questions/ANSWERS-2026-12-20-asset-details-layout.md)).
- **Read-only fields:** the same labels, ordering, and grid as the asset form, rendered as plain values (`.detail-list` rows or read-only field surfaces styled like the location picker's `.coord-box`), never as enabled inputs; asset number and registration date (Gregorian `DD/MM/YYYY`, Riyadh timezone) are read-only. Category shows the category name; status shows the status badge with glyph and label.
- **Location card:** a read-only Leaflet map (`.map-picker` styling) showing the asset pin at its stored location without crosshair cursor, GPS shortcut, draggable pin, coordinate inputs, or nearby warning; the map still pans/zooms and stays RTL/LTR-aware ([DS-031](README.md#ds-031)).
- **Media card:** the photo when present from the authenticated endpoint in the `.photo-preview` thumbnail/placeholder frame with alt text ("Photo of <asset number> — <name>"), or a clear "No photo" state in the `.photo-drop`/`.photo-preview` placeholder style; notes when present or a clear no-notes state. No upload or remove controls.
- **Actions:** a secondary "View on map" button (map icon) linking to `/map?asset=<id>`, where the map selects and locates the asset marker ([PRD-025](../prds/PRD-025-map-asset-details.md)); the System Admin keeps the edit path only from the `/assets` list Edit action.
- **States:** loading skeleton matching the page layout; a localized not-found state with a back-to-list button for missing or soft-deleted assets; a localized error alert with retry for other load failures ([DS-038](README.md#ds-038)). No page errors in either locale or viewport.

## Shell: topbar, sidebar, language switch, user chip

- **Topbar:** height 56px, surface, 1px bottom border, padding `0 16px` (`0 10px` ≤640px), flex align-center, gap 12px, z-index 30. Brand group: 34px brand logo (radius 6px, bg primary-50, fg primary-600, 1px primary-100 border) + name 15px/700 + sublabel 11px/400 muted (line-height 1.2, hidden ≤640px). End group gap 8px: language button (globe icon + target language label, height 34px, padding 0 10px, border, radius 6px, 12.5px/500, surface, hover neutral-50), user chip (`.user-chip`: flex gap 8px, padding 4px 8px 4px 4px, 1px border, radius full, surface; 28px avatar circle secondary-50/secondary-700 12px/700; name 12px/600 and role 10.5px muted, both line-height 1.2; whole user chip hidden ≤640px, matching the prototype under [DS-040](README.md#ds-040) ([owner answer 2026-12-19](../open-questions/ANSWERS-2026-12-19-visual-parity-follow-ups.md))), logout icon button. The prototype role-switch control is demo-only and excluded.
- **Sidebar:** width 228px (64px ≤980px), surface, 1px inline-end border, padding 12px (8px ≤980px), flex column gap 2px, overflow-y auto. `.nav-label` 11px muted, padding 8px 10px 4px, letter-spacing .02em, hidden ≤980px. `.nav-item` flex gap 10px, padding 9px 10px, radius 6px, `color.text.secondary`, 500 13.5px, 1px transparent border, hover bg neutral-100 fg text-primary; active bg primary-50, fg primary-700, border primary-100, 600. Nav order: Dashboard, Assets, Map, Categories (admin only), Accounts (admin only). At ≤980px items become centered icon-only with localized `aria-label`/tooltip; labels hidden. Demo footer buttons and `sidebar-footer` are excluded.
- **Language switch:** single indicator showing the target language label in the target language, globe icon; switching immediately updates `<html lang dir>`, stored preference, and number/date formatting ([PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md)); available on sign-in and all shell pages.
- **User chip / account:** shows avatar initials, full name, role (no email) above 640px; hidden entirely at ≤640px so the topbar keeps brand, language switch, and logout; logout is a separate icon button in the topbar; no dropdown demo menu.

## Sign-in page

- **Wrapper (`.login-wrap`):** grid `1fr 1fr`, min-height 100vh, bg `color.surface.subtle`; one column at ≤980px with brand panel hidden.
- **Brand panel (`.login-brand`):** linear-gradient(150deg, primary-800, primary-600 65%, `#1E8164`), white text, padding 48px, relative overflow hidden, decorative circles (380px bottom/end `rgba(255,255,255,.08)`, 260px top/start `rgba(255,255,255,.06)`); brand mark gap 12px, 18px/700 with 40px logo radius 6px bg `rgba(255,255,255,.14)` border `rgba(255,255,255,.28)`; `h1` 32px/700 line-height 1.3 max-width 420px; paragraph `rgba(255,255,255,.82)` max-width 400px margin-top 8px; `.login-points` list gap 10px margin-top 24px, items 13px `rgba(255,255,255,.9)` gap 8px with check icons; `.login-foot` demo text excluded.
- **Form panel (`.login-panel`):** grid centered, padding 32px; `.login-card` max-width 400px, width 100%, padding 28px, radius 8px, 1px border, `shadow.md`, surface. Topline language button above heading; `h2` 22px/700; subtitle 13px muted margin 4px 0 20px; username field with user icon and lock/password field with lock icon; generic error alert (role alert) on failed sign-in; primary submit button full width. No prefilled demo credentials, no demo login buttons, no demo error trigger.

## Not-authorized view

- **Layout (`.unauth`):** min-height 420px, grid place-items center, padding 32px, centered text. `.code` 52px/700 `color.secondary.200`, line-height 1.1, text `403`; `h2` 18px margin-top 8px; paragraph 13px muted max-width 380px margin 6px auto 16px; button back to dashboard home. Shown when a Viewer opens an admin-only route or an API returns 403; never reveals admin-only data.
