# Typography

## Families ([DS-010](README.md#ds-010))

| Script | Family | Fallback |
|---|---|---|
| Arabic | IBM Plex Sans Arabic | IBM Plex Sans, system-ui, Segoe UI, sans-serif |
| Latin / English | IBM Plex Sans | system-ui, Segoe UI, sans-serif |
| Monospace (asset numbers, codes) | IBM Plex Mono | ui-monospace, SFMono-Regular, monospace |

Fonts load from the Google Fonts CDN with `display=swap` and the fallbacks above ([DS-021](README.md#ds-021)); self-hosting is an optional deployment improvement. Page-load measurements must state whether fonts were warm or cold.

## Scale ([DS-011](README.md#ds-011))

The scale is 1.25 on a 16px base with Arabic line-height lifts from [tokens.md](tokens.md):

| Role | Token | Weight |
|---|---|---|
| Page title | `text.2xl` (24px) or `text.3xl` on wide desktop | semibold 600 |
| Section title | `text.lg` (18px) | semibold 600 |
| Card/KPI label | `text.sm` (14px) | medium 500 |
| KPI value | `text.2xl` (24px) | semibold 600 |
| Body / table cell | `text.sm` (14px) or `text.base` (16px) | regular 400 |
| Caption / help text | `text.xs` (12px) | regular 400 |
| Asset number | `font.mono`, `text.sm` | medium 500 |

## Rules

- Use the family matching the active language; Arabic text uses `font.arabic` and receives the Arabic line-height token. Never apply letter-spacing to Arabic text.
- Use `tracking.tight` only on large Latin headings, never on Arabic.
- Hierarchy uses size, weight, and spacing; avoid all-caps Latin labels inside Arabic screens.
- Line length: body text 45–75 Latin characters or the Arabic equivalent; tables may be denser.
- Form labels are always visible; placeholders are examples, never labels.
- Error text uses `color.status.out.fg`, size `text.xs` or `text.sm`, and never replaces the label.

## Numbers and dates ([DS-020](README.md#ds-020))

- Displayed numerals use Western digits (0–9) in both languages.
- Dates display Gregorian `DD/MM/YYYY` in the Riyadh timezone (UTC+3), for example `16/12/2026` for registration dates and date filters.
- Asset numbers (`AST-000123`), coordinates, and counts use Western digits; asset numbers use the monospace family.
- Charts and tables use the same number formatting; no Arabic-Indic digits are shown in this release.
