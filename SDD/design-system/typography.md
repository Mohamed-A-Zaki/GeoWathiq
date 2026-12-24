# Typography

## Families ([DS-010](README.md#ds-010))

| Script | Family | Fallback |
|---|---|---|
| Arabic | IBM Plex Sans Arabic | IBM Plex Sans, Segoe UI, Tahoma, sans-serif |
| Latin / English | IBM Plex Sans | Segoe UI, Tahoma, sans-serif |
| Monospace (asset numbers, codes, tabular figures) | IBM Plex Sans with `font-variant-numeric: tabular-nums`; IBM Plex Mono optional for raw codes | ui-monospace, SFMono-Regular, monospace |

The prototype loads IBM Plex Sans Arabic 400/500/600/700 and IBM Plex Sans 400/500/600/700 from the Google Fonts CDN with fallbacks above ([DS-021](README.md#ds-021)); `--font-ar` and `--font-en` swap by language (`html[lang="en"] body` uses the Latin stack). Self-hosting is an optional deployment improvement. Page-load measurements must state whether fonts were warm or cold.

## Fixed pixel scale ([DS-040](README.md#ds-040))

[DS-011](README.md#ds-011) (1.25 type scale on a 16px base) is superseded by [DS-040](README.md#ds-040). The design system now uses the prototype's fixed pixel scale with a 14px base and `line-height: 1.5`; Arabic and English share the same sizes, and line heights come from the tokens in [tokens.md](tokens.md).

| Role | Token | Size / line-height | Weight |
|---|---|---|---|
| Sign-in brand headline | `text.display` | 32px / 1.3 | 700 |
| Sign-in card heading, page title | `text.3xl` | 22px / 1.35 | 700 |
| KPI value | `text.kpi` | 28px / 1.25 | 700 |
| Not-authorized code | `text.code` | 52px / 1.1 | 700 |
| Topbar brand name | `text.lg` | 15px / 1.35 | 700 |
| Dialog title | `text.xl` | 16px / 1.35 | 700 |
| Dashboard card heading, empty state title, brand mark | `text.base` | 14px / 1.35–1.5 | 600–700 |
| Body base, table cell, input value, nav item, button | `text.md` / `text.md.plus` / `text.base` | 13px–14px | 400–500 |
| Form label, alert, language button, detail list, pagination | `text.sm.plus` | 12.5px | 400–600 |
| Table header, range text, page button, `.num`, KPI label, avatar, user name, coord box, cluster count | `text.sm` | 12px | 400–800 |
| Badge, help/error text, chip, legend, cell sublabel | `text.xs.plus` | 11.5px | 400–600 |
| Brand sublabel, nav label, counter, KPI note, picker hint, detail `dt` | `text.xs` | 11px | 400–600 |
| User chip role, map attribution | `text.2xs` | 10.5px | 400 |

Weights used: 400 regular, 500 medium, 600 semibold, 700 bold, 800 extrabold (cluster count).

## Rules

- Use the family matching the active language; never apply letter-spacing to Arabic text. `.nav-label` uses `letter-spacing: .02em`.
- Hierarchy uses size, weight, and spacing; avoid all-caps Latin labels inside Arabic screens.
- Line length: body text 45–75 Latin characters or the Arabic equivalent; tables may be denser.
- Form labels are always visible; placeholders are hints, never labels.
- Error text uses `color.status.out.fg`, size `text.xs.plus`, and never replaces the label.
- Element-level sizes, line heights, and weights are listed in [tokens.md](tokens.md#typography-tokens) and [components.md](components.md).

## Numbers and dates ([DS-020](README.md#ds-020))

- Displayed numerals use Western digits (0–9) in both languages.
- Dates display Gregorian `DD/MM/YYYY` in the Riyadh timezone (UTC+3), for example `16/12/2026` for registration dates and date filters.
- Asset numbers (`AST-000123`), coordinates, and counts use Western digits; numeric table cells, KPI values, status counts, coordinate boxes, and character counters use `font-variant-numeric: tabular-nums`.
- Charts and tables use the same number formatting; no Arabic-Indic digits are shown in this release.

## AI assistant text

Assistant bubbles, confirmation summaries, and memory summaries reuse the existing scale: message body `text.md` 13px / 1.65 (line height chosen for mixed Arabic/Latin chat text), chat titles `text.md` 600, role/meta `text.xs.plus` 11.5px `color.text.muted`, confirmation-card headings `text.md` 600, memory summary `text.md` 13px / 1.65, and composer input `text.md.plus` 13.5px. No new font family or text size is introduced; reply language follows the user's latest message independently of the UI language ([PRD-055](../prds/PRD-055-ai-assistant-reply-language.md), [DS-054](README.md#ds-054)).
