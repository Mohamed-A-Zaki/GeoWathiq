# Accessibility

Baseline: **WCAG 2.2 AA** ([DS-017](README.md#ds-017)). Visual values align to the approved prototype under [DS-040](README.md#ds-040), while accessibility requirements below remain mandatory and take precedence where the prototype is silent. Final conformance is verified during implementation and testing under the documented conditions in the [Engineering Planning test conditions](../engineering-plan/TEST-CONDITIONS.md).

## Requirements

1. **Text contrast** ≥ 4.5:1; large text ≥ 3:1; UI components and graphical objects ≥ 3:1 (calculated pairs in [colors.md](colors.md)).
2. **Keyboard:** every interactive element is reachable by Tab/Shift+Tab in logical visual order; Enter/Space activate; Escape closes dialogs/dropdowns; arrow keys move within select menus and pagination where appropriate; focus never gets trapped except inside a modal.
3. **Visible focus:** focus-visible uses a 2px solid `color.focus.ring` outline (`#36566F`) with 2px offset; form controls use the focus border plus `0 0 0 3px rgba(54,86,111,.18)` shadow; never removed ([DS-024](README.md#ds-024), [DS-040](README.md#ds-040)).
4. **Labels and errors:** every input has a persistent visible label and programmatic name; required fields marked; help text and errors associated via `aria-describedby`; error summary near the form and field-level messages; errors do not rely on color alone.
5. **Status:** badges and map markers include text/glyph (`✓` / `!` / `×`), not color only ([DS-007](README.md#ds-007), [DS-032](README.md#ds-032)).
6. **Targets:** touch targets ≥ 44×44 CSS px; the prototype's smaller visual controls (34–36px buttons, 30px page buttons, 28px markers) keep an invisible 44px hit area on pointer-coarse devices without changing their visual size ([DS-039](README.md#ds-039), [DS-040](README.md#ds-040)); pointer targets ≥ 24×24 on desktop.
7. **Structure:** one main landmark, header, navigation, page title as `<h1>`, logical heading levels; tables use real headers (`th scope`); sortable headers expose `aria-sort`.
8. **Dialogs:** `role="dialog"`, `aria-modal="true"`, labelled by title, focus moved inside on open and returned on close; background inert. The prototype's centered full-width mobile dialog with 16px gutters is the visual reference ([DS-040](README.md#ds-040)); focus and Escape behavior follow [DS-039](README.md#ds-039).
9. **Live updates:** toasts and non-blocking warnings (`role="status"`), validation and submit errors (`role="alert"`), without stealing focus.
10. **Images:** asset photos have localized alt text (name + asset number); decorative icons hidden from assistive tech.
11. **Map:** Leaflet map has a labelled region; essential asset data is available in the details panel and in the asset list; the asset form has keyboard-editable latitude/longitude fields as an alternative to pin dragging; map markers are reachable via the list/details alternative (Leaflet markers are not keyboard-focusable by default, so the list/details panel must provide equivalent access).
12. **Motion and animation:** respect `prefers-reduced-motion`; no flashing content; loading states announced without repeated noise; skeleton shimmer and smooth scrolling are disabled under reduced motion.
13. **Zoom and reflow:** usable at 200% browser zoom and 320px CSS viewport width without loss of content or horizontal page scrolling; tables scroll within their card.
14. **Language:** every screen and message is available in Arabic and English; `<html lang dir>` matches the active locale; document title is localized.
15. **Charts:** every chart/bar breakdown has an accessible name and an adjacent or companion exact data view; zero-count rows are present in DOM and visible.
16. **AI assistant ([DS-046](README.md#ds-046) to [DS-054](README.md#ds-054)):** the chats page uses a labelled conversation list (`aria-current` on the active chat), a labelled thread log/region, and `role="log"`/polite live announcements for completed assistant replies and errors (not for every streamed token); message speakers are identified in text, not color alone; write-confirmation cards are labelled groups with text-labelled Confirm/Cancel buttons, never auto-confirm, and announce state changes politely; the memory dialog and delete/rename dialogs are labelled, trap focus, return focus to their trigger, and default focus to the safe Cancel action; the composer has a programmatic name (placeholder is not the only label), Enter sends and Shift+Enter inserts a newline, the send button is disabled for blank input or while streaming, and error events use `role="alert"` with a keyboard-reachable Retry; streaming/typing dots and the text cursor respect reduced motion; chat titles, summaries, and message text wrap without horizontal page scroll at 320px and 200% zoom; the sidebar assistant item and icon-only controls have localized `aria-label`s and tooltips.

## Test approach

- Automated checks during implementation: axe-core or equivalent in Playwright for all key pages in both languages and role types; keyboard smoke tests for login, asset create/edit, delete confirm, account create/edit/reset, category dialog, filters, pagination, map selection; assistant smoke tests for chat list keyboard/menu, rename/delete dialogs, composer Enter/Shift+Enter, confirmation card confirm/cancel keyboard flow, memory dialog view/clear, and reduced-motion streaming state.
- Manual review: focus order and visibility, screen-reader labels for Arabic and English, 200% zoom, reduced motion, color-blind simulation for status pairs.
- Visual-parity checks record desktop/mobile and Arabic/English screenshots against the prototype excluding demo-only elements ([DS-040](README.md#ds-040)); accessibility defects found there are routed as tasks.
- Report results in the task verification and the test evidence required by [TDR-020](../tdrs/TDR-020-testing-strategy.md).

## Known limits for the trial

- Leaflet pan/zoom gestures are pointer/touch-first; keyboard alternative fields cover location entry in the asset form, and map details are mirrored in asset details/list views.
- No separate screen reader-specific build is planned; standard semantic HTML and ARIA are used.
- Accessibility defects found in implementation are fixed through a new task or a review finding routed by the SDD process, never by silent edits.
