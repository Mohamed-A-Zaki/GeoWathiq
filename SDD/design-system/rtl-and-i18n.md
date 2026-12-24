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
- Missing translation keys are treated as defects; tests cover both locales for key flows.

## AI assistant content ([DS-046](README.md#ds-046) to [DS-054](README.md#ds-054))

- The assistant chats page follows the page direction and logical properties: the conversation list pane is at the inline-start, borders use `border-inline-end`, and the mobile Sheet opens from the inline-start; in LTR the same rules place the list at the left and bubbles swap sides automatically.
- User bubbles align to the inline-end, assistant bubbles to the inline-start; action rows in confirmation cards (Confirm/Cancel) follow reading order with the primary confirm at the inline-end side; `send-horizontal` mirrors with `rtl:rotate-180`; `sparkles`, `brain`, `ellipsis-vertical`, `refresh-cw`, `check`, `x`, and `trash-2` do not mirror.
- Message text, chat titles, confirmation summaries, and memory summaries follow the page direction; mixed-script tokens (asset numbers such as `AST-000123`, dates, coordinates) use bidi isolation (`<bdi>` or `unicode-bidi: isolate`) per [DS-023](README.md#ds-023)/[DS-031](README.md#ds-031), never a forced `dir="ltr"`/`dir="auto"` on containers.
- The assistant's reply language follows the language of the user's latest message ([PRD-055](../prds/PRD-055-ai-assistant-reply-language.md)) independently of the UI locale; UI labels, empty states, errors, and confirmation-card headings remain in the active UI language.
- Memory summaries and chat titles are shown exactly as stored, with paragraphs/lists wrapping naturally; clearing memory or deleting a chat only changes the user's own data and keeps all other localized UI strings unaffected.

## Arabic typography and search

- Arabic text uses `font.arabic` with the Arabic line-height tokens; never apply letter-spacing or uppercase transforms to Arabic.
- Arabic and English text within one line wrap and align naturally; avoid mixing direction symbols inside strings; isolate data tokens where necessary.
- Search supports Arabic spelling variants (alef and hamza forms, taa marbuta), diacritics (tashkeel), and tatweel through normalization on the backend; displayed and stored asset names are never normalized in place ([PRD-022](../prds/PRD-022-asset-search-and-filtering.md)).
