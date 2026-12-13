# Typography

Values live in [tokens.md](tokens.md). Families and scale follow the brief;
script handling follows [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md).

## Families

| Script | Token | Family | Note |
|---|---|---|---|
| Latin | `font.family.latin` | IBM Plex Sans | English UI and Latin text. |
| Arabic | `font.family.arabic` | IBM Plex Sans Arabic | Arabic-first UI (default locale). |
| Mono/numeric | `font.family.mono` | IBM Plex Mono | Asset numbers and codes. |

Pairing: when the locale is English, use `font.family.latin`; when Arabic, use
`font.family.arabic` with `font.family.latin` as fallback for any Latin runs.
Both families come from the same IBM Plex superfamily, so weights and shapes
stay consistent.

**Delivery:** load the fonts from the Google Fonts CDN with a `<link>` in
`frontend/index.html` (preconnect to `fonts.googleapis.com` and
`fonts.gstatic.com`), and declare the same families in
`frontend/src/styles/theme.css` ([DS-021](README.md#ds-021)). Self-hosted
`woff2` subsets are not used.

## Type scale

1.25 ratio on the base size (`font.size.base`). Sizes and line heights are the
`font.size.*` tokens.

| Role | Size token | Weight | Use |
|---|---|---|---|
| Display | `font.size.4xl` | `font.weight.bold` | Auth / empty-page headline |
| H1 | `font.size.3xl` | `font.weight.semibold` | Page title |
| H2 | `font.size.2xl` | `font.weight.semibold` | Section title |
| H3 | `font.size.xl` | `font.weight.semibold` | Card / panel title |
| H4 | `font.size.lg` | `font.weight.medium` | Subsection |
| Body | `font.size.base` | `font.weight.regular` | Paragraphs, table cells |
| Body strong | `font.size.base` | `font.weight.medium` | Emphasis |
| Small | `font.size.sm` | `font.weight.regular` | Help text, metadata |
| Caption | `font.size.xs` | `font.weight.medium` | Badges, overline labels |

Line heights come from the same token row (Latin vs Arabic column). Never set a
line height below its paired size.

## Weights

`font.weight.regular`, `.medium`, `.semibold`, `.bold` only. Avoid `300` and
`800+`; the government identity should read as steady, not decorative.

## Arabic adjustments

- **Letter spacing is always `font.letterSpacing.normal`** for Arabic — never
  apply `font.letterSpacing.tight` to Arabic text.
- Use the **Arabic line-height column**; Arabic needs more vertical room than
  Latin, so headings and body take the taller value.
- Do not uppercase Arabic (there is no case); the `uppercase` utility is only for
  Latin overline labels.
- Numerals: **Western digits (`0–9`)** by default for asset numbers, counts, and
  dates, to match the asset-number format and keep tables aligned. See
  [rtl-and-i18n.md](rtl-and-i18n.md) for bidi rules.

## Latin adjustments

- `font.letterSpacing.tight` may be applied to large Latin headings only
  (`font.size.3xl` and up).
- Tabular figures are used for numeric table columns and asset numbers.

## Asset numbers

Render with `font.family.mono` and tabular figures, `font.size.sm`, so `AST-000123`
strings align in lists and never wrap mid-token. They follow the page direction;
never force `dir="ltr"` ([DS-031](README.md#ds-031)).

## Do / Don't

- **Do** switch the family by locale, not per component.
- **Do** keep one H1 per page.
- **Don't** mix Arabic and Latin display sizes to "balance" a line; use the
  locale scale and let bidi reorder naturally.
- **Don't** use color alone to mark a link inside body text; underline it.
