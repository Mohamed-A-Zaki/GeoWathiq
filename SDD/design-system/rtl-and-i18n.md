# RTL and internationalization

The UI is **Arabic-first** (default locale `ar`, RTL) with English (`en`, LTR)
switching and a persisted preference ([PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md)). Implementation uses
react-i18next ([TDR-019](../tdrs/TDR-019-i18n-react-i18next.md)). Tailwind v4 and
shadcn/ui support logical properties natively ([TDR-003](../tdrs/TDR-003-tailwind-v4.md)).

## Direction

- `<html>` gets `lang` and `dir` from the active locale (`rtl` for `ar`, `ltr`
  for `en`).
- Build with **logical properties only** in layout and spacing:
  CSS `margin-inline`, `padding-inline`, `inset-inline`; Tailwind `ms-*`/`me-*`,
  `ps-*`/`pe-*`, `start-*`/`end-*`, `text-start`/`text-end`, `rounded-s-*`/
  `rounded-e-*`, `border-s`/`border-e`.
- Never use physical `left`/`right`, `ml-*`/`mr-*`, or `text-left`/`text-right`
  for layout.

## What mirrors and what does not

| Mirrors in RTL | Does not mirror |
|---|---|
| Overall layout, sidebar side, drawer side, progress/step order | Map tiles and geographic content |
| Directional icons: chevrons, arrows, back/forward, undo/redo | Logos, brand marks, status glyphs |
| Text alignment and reading order | Photos and images (never flip people/places) |
| Dropdown/popover alignment (to the start edge) | Numerals themselves (see below) |

The [Page header](components.md#page-header) back control sits on the inline-start
and its arrow mirrors in RTL ([DS-026](README.md#ds-026)); the scroll container
itself is direction-neutral.

## Arabic typography

- Use `font.family.arabic`; letter spacing stays `font.letterSpacing.normal`.
- Use the Arabic line-height values in [tokens.md](tokens.md).
- Do not uppercase Arabic; `uppercase` is Latin-only.
- Avoid forcing bold sizes that clip Arabic ascenders/descenders; test 200% zoom.

## Numbers, dates, and identifiers

- **Numerals:** Western digits (`0–9`) by default, to match asset numbers and keep
  numeric columns aligned.
- **Asset numbers** (`AST-000123`) are **LTR tokens**: wrap them so they never
  reorder inside RTL text (e.g. `dir="ltr"` / bidi isolation), and render them in
  `font.family.mono` with tabular figures.
- **Dates:** localized display per locale; store/format as ISO in the API. Show
  dates in the user's locale; keep the numeric format unambiguous.
- **Coordinates** (map, pin): always `lat, lng` in LTR with a fixed decimal
  separator; never localize the decimal point in a copyable value.

## Bidirectional text

- Isolate mixed-direction runs (asset numbers, emails, coordinates) with unicode
  bidi isolation (or `dir` attributes) so punctuation stays on the correct side.
- **Editable inputs follow the page direction** ([DS-023](README.md#ds-023)):
  do not force `dir="ltr"` on an input, including email fields, so the label,
  placeholder, and typed text share the page's direction.
- Emails and URLs **shown as read-only data** inside RTL text still stay
  LTR-isolated; the isolation applies to the value, not to an editable field.
- Placeholder and error text follow the field's direction, which is the page's
  direction for editable inputs.

## Text expansion

- English strings are often longer/shorter than Arabic; never fix button widths
  to the Arabic length. Let controls grow and truncate with tooltips only for
  non-critical labels.
- Test truncation for nav labels, table headers, and badges in both locales.

## Do / Don't

- **Do** switch direction at the document root, then rely on logical utilities.
- **Do** keep asset numbers and coordinates LTR and isolated.
- **Don't** hard-code `left`/`right` or flip images/map tiles.
- **Don't** assume Arabic is always shorter than English.
