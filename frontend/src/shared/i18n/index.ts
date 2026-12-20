/**
 * Thin public entry point for the i18n layer. Configuration and initialization
 * live in `config.ts`; existing imports from `@/shared/i18n` keep working.
 */
export {
  DEFAULT_LANGUAGE,
  DEFAULT_NAMESPACE,
  LANGUAGE_STORAGE_KEY,
  SUPPORTED_LANGUAGES,
  applyDocumentLanguage,
  getCurrentLanguage,
  i18n,
  isSupportedLanguage,
  normalizeLanguage,
  resources,
  setLanguage,
  type SupportedLanguage,
} from './config'
