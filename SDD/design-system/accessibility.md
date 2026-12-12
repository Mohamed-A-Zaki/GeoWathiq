# Accessibility

Baseline: **WCAG 2.2 Level AA** (assumed default, confirmed). This is a
government-facing product, so accessibility is a requirement, not an add-on.

## Contrast

Every recommended text/background and control/background pair is calculated and
listed in [colors.md](colors.md) (calculated, not approximate). Rules:

- Normal text ≥ 4.5:1; large text (≥ `font.size.lg` bold or `font.size.2xl`) ≥ 3:1.
- Control boundaries, focus indicators, and meaningful icons ≥ 3:1.
- Decorative dividers (`color.border.default`) are not control boundaries and are
  exempt; input/focus boundaries use `color.border.strong` / `color.focus.ring`.
- Status is never color-only: always text, and an icon on the map.
- The custom scrollbar thumb (`color.scrollbar.thumb`) is ≥3:1 against its track
  (`color.scrollbar.track`); the thumb is always visible, and hover only raises
  its contrast — it is never hidden.

## Focus

- Every focusable element shows a visible focus indicator:
  `focus.width` outline in `color.focus.ring` with `focus.offset` offset in
  `color.focus.offset`.
- Focus is never removed (`outline: none`) without an equal or better replacement.
- Focus order follows the DOM and visual order in both directions.

## Target size

- Touch devices: interactive targets ≥ `layout.touch.target.min`, including
  the compact table's row actions (increase hit area, not visual density).
- Desktop pointer: at least the WCAG 2.2 minimum target size, with spacing
  between adjacent targets.
- Icon buttons keep `icon.size.md` glyphs inside a ≥ `space.8` hit area.

## Keyboard

- All functionality is keyboard-operable: create/edit/delete, search, filter,
  map pin placement (with the text alternative), language switch, logout.
- Menus, selects, dialogs, and drawers follow the standard keyboard model
  (arrows, Enter/Space, Escape, Tab traps in modals, focus returns on close).
- A "skip to content" link is the first focusable element.
- The main content region is the scroll container and is keyboard-scrollable; it
  keeps the `main` landmark and never traps focus.
- No keyboard traps outside intentional modal containment.

## Forms

- Every control has a programmatic label; placeholders are not labels.
- Required fields are marked visually and with `aria-required`; errors are
  inline, specific, and linked with `aria-describedby` + `aria-invalid`.
- Error summaries (if used) link to the field.
- Do not disable submit to hide validation; validate and explain.

## Color and meaning

- Never use color as the only channel (status, errors, required, links).
- Links in body text are underlined.
- Charts use labels and patterns/values, not hue alone.

## Motion

- Honor `prefers-reduced-motion: reduce` (see [motion.md](motion.md)).
- No content is gated on animation completion.

## Screen reader and structure

- One `<h1>` per page; headings in order.
- Landmarks: `header`, `nav`, `main`, `aside` for panels; `aria-current` for the
  active nav item.
- Tables use real `table`/`th`/`caption` semantics; sortable headers expose
  `aria-sort`.
- Live regions: toasts (`role="status"`), errors (`role="alert"`), and async
  results are announced politely.
- The map has a keyboard-focusable container, an announced status legend, and a
  text list alternative (asset list) so map-only information is never lost.
- Icon-only controls (page-header back, row-action menu) expose a localized
  `aria-label`; icons that decorate a labelled action are `aria-hidden`.
- Images: the asset photo has meaningful alt text; decorative images are hidden.

## Language and direction

- `<html lang>` and `dir` follow the active locale (Arabic default, RTL;
  English, LTR) — [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md).
- Announce language changes within the page when mixed runs appear.
- Numbers and dates use the locale formatting rules in
  [rtl-and-i18n.md](rtl-and-i18n.md).

## Testing

- Automated: axe (or equivalent) on key screens in both locales.
- Manual: keyboard-only pass, screen-reader pass on login, asset list, asset form,
  map, and dashboard; zoom to 200% and 400% without loss of function.
- These checks are recorded against tasks during implementation, not asserted
  here.
