/**
 * Approved Arabic/English search normalization (PROJECT-TECHNICAL-SPEC
 * "Search normalization and matching", DB-011). It is applied identically to
 * `assets.name_search` and to search terms and never changes stored or
 * displayed names.
 *
 * Order: Unicode lowercase (Latin case-insensitivity), remove tashkeel
 * (`U+064B-U+065F`, `U+0670`) and tatweel (`U+0640`), unify alef forms
 * (`أ إ آ ٱ` -> `ا`), `ة` -> `ه`, `ى` -> `ي`, `ؤ` -> `و`, `ئ` -> `ي`, remove
 * hamza (`ء`), collapse whitespace, and trim.
 */
export function normalizeAssetNameForSearch(name: string): string {
  return name
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
    .replace(/\u0629/g, '\u0647')
    .replace(/\u0649/g, '\u064A')
    .replace(/\u0624/g, '\u0648')
    .replace(/\u0626/g, '\u064A')
    .replace(/\u0621/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
