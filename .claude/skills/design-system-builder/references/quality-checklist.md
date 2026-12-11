# Quality checklist (run before presenting)

Structure:
- [ ] Only `.md` files exist, inside `SDD/design-system/`; no CSS, JSON, theme config, code, images, placeholder files, or other folders; no existing project file was touched.
- [ ] `README.md` lists every file, states which conditional files were skipped and why, and contains the decision log and pending list.
- [ ] Conditional files (`motion.md`, `iconography.md`, `rtl-and-i18n.md`) exist if and only if the brief, TDRs, or PRDs call for them.

Tokens:
- [ ] Every value (hex, size, duration, radius, shadow) is defined once, in `tokens.md`; other files refer to tokens by name.
- [ ] Tokens are in three tiers (primitive, semantic, component); components use semantic or component tokens, never primitives.
- [ ] Semantic token names describe purpose, not appearance; names follow one convention (and `SDD/ARCHITECTURE.md` if present); no duplicates.
- [ ] Every semantic color has a light value, and a dark value if dark mode is Approved.

Color and accessibility:
- [ ] The user's brand colors appear exactly as given (same hex) in `tokens.md`.
- [ ] Every recommended text/background and UI/background pair has a calculated contrast ratio (AA: 4.5:1 text, 3:1 large text/UI); failures are fixed or explicitly flagged; hand-calculated numbers are labeled approximate.
- [ ] Focus style, minimum target size, keyboard behavior, and "color is never the only signal" are specified in `accessibility.md`.

Components:
- [ ] Only components required by the PRDs/TDRs (plus foundational ones those screens need) are specified.
- [ ] Each component names the library component it customizes (from an Approved TDR) and lists variants, sizes, states, tokens, accessibility notes, RTL notes, one do and one don't.
- [ ] Every token used by a component exists in `tokens.md`.

Framework and RTL:
- [ ] `framework-mapping.md` maps every token family to the Approved library/styling tool, from current documentation, and says what cannot be expressed.
- [ ] If RTL/Arabic is required: logical properties, mirroring rules, and an Arabic-capable font are specified; icon mirroring is listed.

Decisions:
- [ ] One decision-log row per DS decision with a permanent, unique, never-reused ID, also tagged `[DS-NNN]` where it applies.
- [ ] The row matches the source: exact options for Open; "Provided by the user" for Stated; "Derived from ..." for Derived; "Assumed default" for Default; "Blocked by ..." for Blocked.
- [ ] Open rows list the exact options offered, in order, with the recommended (⭐) and chosen (✅) marked and "Not decided yet" present.
- [ ] Status is consistent: Approved only if an option was chosen, stated, derived, or confirmed; "Not decided yet" and Blocked always mean Not approved, with no invented values.
- [ ] No decision relies on a Not approved TDR/PRD as if it were decided: such decisions are Blocked.

Consistency:
- [ ] No two decisions or files contradict each other, and none contradicts an Approved TDR or PRD.
- [ ] Tokens, foundation files, components, framework mapping, decision log, and pending list agree with each other.
- [ ] When run for a feature, every new record lists that feature's PRDs in Related, and nothing already Approved was re-asked or edited.
