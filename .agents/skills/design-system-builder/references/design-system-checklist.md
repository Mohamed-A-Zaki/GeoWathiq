# Design system topic checklist

Use this to find decisions nobody made yet. Skip topics that clearly do not apply; list them as deferred only if they will matter later. Always follow the user's brief, the Approved TDRs (UI library, styling approach, icons, dark mode, RTL), and the Approved PRDs (screens, roles, languages).

## 1. Brief and brand
- Style direction (keywords), tone, target users and devices; reference sites; logo and existing brand guide.
- Brand colors given (hex or description) and the role of each (primary, secondary, accent).

## 2. Color
- Scales (50-900) for each brand color and the neutral palette; neutral tint (pure, cool, warm).
- Semantic roles: primary/action, secondary, success, warning, danger, info; surface levels; text levels (primary, secondary, muted, disabled, inverse); border levels; focus ring; overlay.
- State colors: hover, active, selected, disabled, visited links.
- Data/status colors for badges, charts, and tables (if the PRDs need them).
- Dark mode: none, later, or now; if now, a separate value for each semantic token (not an inverted palette).
- Contrast: calculated ratio for every text/background and UI/background pair (AA: 4.5:1 text, 3:1 large text and UI).

## 3. Typography
- Font families (UI, headings, mono) with fallbacks and loading strategy as decided in TDRs; an Arabic-capable family and Latin pairing if RTL/Arabic is required.
- Type scale (base size, ratio or fixed steps), weights, line heights, letter spacing; roles (display, h1-h6, body, caption, label, code).
- Arabic adjustments: larger size or line height, no letter spacing, numeral style.

## 4. Spacing and layout
- Base unit (4px or 8px) and spacing scale; grid, columns, gutters, breakpoints, container widths.
- Page patterns the PRDs need (dashboard shell, list + detail, form page, auth pages); density (compact/comfortable).

## 5. Shape and elevation
- Radius scale; border width and style; shadow or border-based elevation; z-index layers (dropdown, sticky, modal, toast).

## 6. Motion
- Durations and easing; which interactions animate; reduced-motion behavior; or deferred.

## 7. Iconography
- Icon library from the TDR; sizes; stroke vs filled; color rules; which icons mirror in RTL.

## 8. Tokens
- Naming convention and tiers (primitive, semantic, component); stability rules; how new tokens are added; light/dark value pairs.

## 9. Components
- Inventory derived from the PRD screens: buttons, inputs, form fields, selects, checkboxes/radios/switches, tables, cards, modals/drawers, tabs, navigation, badges/status, toasts/alerts, pagination, empty/loading/error states.
- For each: the library component it customizes, variants, sizes, states, tokens, accessibility, RTL.
- Form patterns: labels, help text, validation display, required marking.
- Data patterns: table density, sorting/filtering indicators, empty states, loading skeletons.

## 10. Accessibility
- Baseline from the TDR (e.g. WCAG 2.2 AA); focus style; minimum target size; keyboard behavior; color-not-only; reduced motion; screen reader labels.

## 11. RTL and i18n
- Logical properties (start/end); mirrored layout; icons that flip and those that do not; bidirectional text; number, date, and currency formatting; text expansion.

## 12. Framework mapping
- How tokens map to the chosen library's theme (theme object, CSS variables, config keys); override strategy; what the library cannot express; version notes.

## 13. Governance
- How to add or change a token or component; deprecation rule; where the system is documented and who approves changes.
