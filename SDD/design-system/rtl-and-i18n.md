# RTL and Internationalization

## Languages and default

- **Arabic** is the default locale and first-load direction: `dir="rtl"`, `lang="ar"`.
- **English** is a first-class second locale: `dir="ltr"`, `lang="en"`.
- The language switch is available on the sign-in page and in the app shell on every route, including the dashboard home and map. The chosen language is stored (local storage preference) and persists across reloads and sign-in ([PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md)).
- Switching language updates `<html lang dir>` and re-renders all strings, server error messages (by message key), and number/date formats immediately, without requiring logout.

## Direction rules

- Layout uses CSS logical properties (`margin-inline-start`, `padding-inline-end`, `inset-inline-start`, `border-inline-start`) so components work in both directions without duplicated CSS ([DS-018](README.md#ds-018)).
- Page direction applies to all content, including data tokens, inputs, and the map container; no element hard-codes `dir="ltr"` ([DS-023](README.md#ds-023), [DS-031](README.md#ds-031)). The prototype's `dir="auto"` and `dir="ltr"` attributes are not adopted under [DS-040](README.md#ds-040): [DS-023](README.md#ds-023) and [DS-031](README.md#ds-031) direction rules win.
- Directional icons (back arrow, chevrons, sign-in/out) mirror with `rtl:rotate-180`; direction-neutral icons do not.
- Pagination previous/next follow reading order: “previous” is the start side of the active language.
- If a token mixes scripts or punctuation (for example `AST-000123` or a date range), use Unicode bidi isolation (`<bdi>` or `unicode-bidi: isolate`) for that token only, never a forced page direction.

## Forms and data

- Account forms have no email field. Fields are full name, username, role, status, and password where applicable (create or separate reset). All text inputs follow page direction and are not forced LTR ([DS-023](README.md#ds-023), [DS-034](README.md#ds-034)).
- Category forms show both Arabic and English names as separate required fields with individual character limits; both remain visible in both languages ([DS-035](README.md#ds-035)).
- Asset numbers use Western digits and monospace font; they are read-only and never editable.
- Asset names may contain Arabic, English, or mixed text; store and display the exact entered text, while search normalization handles Arabic variants without changing stored data ([PRD-022](../prds/PRD-022-asset-search-and-filtering.md)).

## Numbers, dates, and time

- Displayed numerals use Western digits (0–9) in both languages ([DS-020](README.md#ds-020)).
- All dates are Gregorian `DD/MM/YYYY` in the Riyadh timezone (UTC+3): registration date, creation dates in lists, date-range filters ([PRD-042](../prds/PRD-042-date-display-and-timezone.md)).
- Date range filter endpoints include both start and end dates; either boundary may be provided alone; filtering converts Riyadh-local calendar dates to UTC instants for comparison with stored timestamps.
- Counts and KPI values use grouping separators appropriate to the active English/Arabic locale while keeping Western digits.

## Localized strings and messages

- All visible strings, labels, validation messages, status names, empty states, toasts, and `aria-label` texts exist in both `ar` and `en` locale resources ([TDR-019](../tdrs/TDR-019-i18n-react-i18next.md)).
- Asset status names: Good = بحالة جيدة, Needs maintenance = يحتاج إلى صيانة, Out of service = خارج الخدمة; English/other UI uses the localized name.
- Backend errors return a machine-readable code plus localization keys/messages; the frontend renders the localized version and never shows raw stack traces.
- Missing translation keys are treated as defects; affected flows are checked manually in both locales in supported browsers and the observation is recorded in the task Implementation record ([PRD-073](../prds/PRD-073-supported-browsers.md), [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md)).

## AI assistant content ([DS-046](README.md#ds-046) to [DS-054](README.md#ds-054))

- The assistant chats page follows the page direction and logical properties: the conversation list pane is at the inline-start, borders use `border-inline-end`, and the mobile Sheet opens from the inline-start; in LTR the same rules place the list at the left and bubbles swap sides automatically.
- User bubbles align to the inline-end, assistant bubbles to the inline-start; action rows in confirmation cards (Confirm/Cancel) follow reading order with the primary confirm at the inline-end side; `send-horizontal` mirrors with `rtl:rotate-180`; `sparkles`, `brain`, `ellipsis-vertical`, `refresh-cw`, `check`, `x`, and `trash-2` do not mirror.
- Message text, chat titles, confirmation summaries, and memory summaries follow the page direction; mixed-script tokens (asset numbers such as `AST-000123`, dates, coordinates) use bidi isolation (`<bdi>` or `unicode-bidi: isolate`) per [DS-023](README.md#ds-023)/[DS-031](README.md#ds-031), never a forced `dir="ltr"`/`dir="auto"` on containers.
- The assistant's reply language follows the language of the user's latest message ([PRD-055](../prds/PRD-055-ai-assistant-reply-language.md)) independently of the UI locale; UI labels, empty states, errors, and confirmation-card headings remain in the active UI language.
- Memory summaries and chat titles are shown exactly as stored, with paragraphs/lists wrapping naturally; clearing memory or deleting a chat only changes the user's own data and keeps all other localized UI strings unaffected.

## EPIC-002 UI/UX enhancement ([DS-056](README.md#ds-056) to [DS-067](README.md#ds-067), pending visual-review approval)

- **Shell ([DS-056](README.md#ds-056), [DS-057](README.md#ds-057)):** the compact navigation drawer opens from the inline-start edge (right in RTL, left in LTR) and the desktop sidebar sits at the inline-start with logical side borders; the topbar menu button stays at the inline-start before the brand; the user menu aligns to the inline-end edge under the trigger and mirrors placement in LTR; `panel-left-close` and `panel-left-open` are directional icons and mirror in RTL (never swap their meaning); `menu`, `user`, `log-out`, `chevron-down`, and `globe` do not mirror. "My account" fields follow page direction with logical row padding; usernames with mixed punctuation may be bidi-isolated, never forced `dir="ltr"`.
- **List toolbar and filter panel ([DS-058](README.md#ds-058), [DS-059](README.md#ds-059)):** search sits at the inline-start of the toolbar and Filters follows it; chips flow from the inline-start; the desktop Popover aligns under the Filters button following the active direction and stays within the viewport; the mobile Bottom Sheet is full width and direction-independent; date-range groups, numeric range inputs, and chip labels follow page direction; `x` and `filter` icons do not mirror.
- **Full-area map ([DS-060](README.md#ds-060), [DS-061](README.md#ds-061)):** the filter panel slides in from the inline-start and the details drawer from the inline-end, so their sides swap between Arabic (panel right, drawer left) and English (panel left, drawer right); borders use `border-inline-start`/`border-inline-end`; overlay controls, chips, legend, and close buttons use logical inset and flow; the Leaflet container follows page direction as baseline ([DS-031](README.md#ds-031)); the close `x`, `filter`, `map-pin`, and status glyphs do not mirror.
- **Dashboard ([DS-062](README.md#ds-062) to [DS-064](README.md#ds-064)):** filter bar fields and buttons follow reading order with Apply at the reading end; horizontal category bars grow from the inline-start (right in RTL, left in LTR) with the track spanning the row in both directions; numeric counts align to the inline-end (left in RTL) and use Western digits; exact tables follow RTL column order; the status donut's fixed status order (Good, Needs maintenance, Out of service) is reading-independent and its table follows page direction; charts/table labels follow the active language.
- **Assistant ([DS-065](README.md#ds-065) to [DS-067](README.md#ds-067)):** the conversation list and collapsed 44px reopen rail sit at the inline-start (right in RTL) with `border-inline-end`; collapse/reopen icons mirror logically (`panel-left-close`/`panel-left-open`); the thread body uses logical `padding-inline` 24px/12px and fills full available width; bubbles keep start/end logical alignment; fenced code blocks stay LTR-readable inside the page direction using bidi isolation / `unicode-bidi` on the code container only where content is code, never forcing the whole page; `.md-table-wrap` scrolls horizontally inside the reply and Markdown table column order follows reading order; links and inline code wrap or scroll locally; `copy`, `check`, and `sparkles` do not mirror; the Copy footer aligns to the inline-end; reply language remains independent of the UI locale ([PRD-055](../prds/PRD-055-ai-assistant-reply-language.md)).
- **Bidi tokens:** list counts, date ranges, asset numbers, coordinates, and chip `"label: value"` strings keep bidi isolation where mixing scripts/punctuation can reorder them, without forcing container direction ([DS-023](README.md#ds-023)).

## Arabic typography and search

- Arabic text uses `font.arabic` with the Arabic line-height tokens; never apply letter-spacing or uppercase transforms to Arabic.
- Arabic and English text within one line wrap and align naturally; avoid mixing direction symbols inside strings; isolate data tokens where necessary.
- Search supports Arabic spelling variants (alef and hamza forms, taa marbuta), diacritics (tashkeel), and tatweel through normalization on the backend; displayed and stored asset names are never normalized in place ([PRD-022](../prds/PRD-022-asset-search-and-filtering.md)).
