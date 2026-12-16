# Accessibility

Baseline: **WCAG 2.2 AA** ([DS-017](README.md#ds-017)). This file records how the design system and prototype apply it; final conformance is verified during implementation and testing under the documented conditions in the [Engineering Planning test conditions](../engineering-plan/TEST-CONDITIONS.md).

## Requirements

1. **Text contrast** ≥ 4.5:1; large text ≥ 3:1; UI components and graphical objects ≥ 3:1 (calculated pairs in [colors.md](colors.md)).
2. **Keyboard:** every interactive element is reachable by Tab/Shift+Tab in logical visual order; Enter/Space activate; Escape closes dialogs/dropdowns; arrow keys move within select menus and pagination where appropriate; focus never gets trapped except inside a modal.
3. **Visible focus:** focus-visible uses the focus ring/inset emphasis never removed ([DS-024](README.md#ds-024)); contrast ≥ 3:1 against adjacent colors.
4. **Labels and errors:** every input has a persistent visible label and programmatic name; required fields marked; help text and errors associated via `aria-describedby`; error summary near the form and field-level messages; errors do not rely on color alone.
5. **Status:** badges and map markers include text/glyph, not color only ([DS-007](README.md#ds-007), [DS-032](README.md#ds-032)).
6. **Targets:** touch targets ≥ 44×44 CSS px; pointer targets ≥ 24×24 on desktop.
7. **Structure:** one main landmark, header, navigation, page title as `<h1>`, logical heading levels; tables use real headers (`th scope`); sortable headers expose `aria-sort`.
8. **Dialogs:** `role="dialog"`, `aria-modal="true"`, labelled by title, focus moved inside on open and returned on close; background inert.
9. **Live updates:** toasts and non-blocking warnings (`role="status"`), validation and submit errors (`role="alert"`), without stealing focus.
10. **Images:** asset photos have localized alt text (name + asset number); decorative icons hidden from assistive tech.
11. **Map:** Leaflet map has a labelled region; essential asset data is available in the details panel and in the asset list; the asset form has keyboard-editable latitude/longitude fields as an alternative to pin dragging.
12. **Motion and animation:** respect `prefers-reduced-motion`; no flashing content; loading states announced without repeated noise.
13. **Zoom and reflow:** usable at 200% browser zoom and 320px CSS viewport width without loss of content or horizontal page scrolling; tables scroll within their card.
14. **Language:** every screen and message is available in Arabic and English; `<html lang dir>` matches the active locale; document title is localized.
15. **Charts:** every chart has an accessible name and an adjacent or companion exact data table; zero-count rows are present in DOM and visible.

## Test approach

- Automated checks during implementation: axe-core or equivalent in Playwright for all key pages in both languages and role types; keyboard smoke tests for login, asset create/edit, delete confirm, account create/edit/reset, category dialog, filters, pagination, map selection.
- Manual review: focus order and visibility, screen-reader labels for Arabic and English, 200% zoom, reduced motion, color-blind simulation for status pairs.
- Report results in the task verification and the test evidence required by [TDR-020](../tdrs/TDR-020-testing-strategy.md).

## Known limits for the trial

- Leaflet pan/zoom gestures are pointer/touch-first; keyboard alternative fields cover location entry in the asset form, and map details are mirrored in asset details/list views.
- No separate screen reader-specific build is planned; standard semantic HTML and ARIA are used.
- Accessibility defects found in implementation are fixed through a new task or a review finding routed by the SDD process, never by silent edits.
