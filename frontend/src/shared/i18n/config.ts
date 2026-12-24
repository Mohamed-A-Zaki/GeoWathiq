import i18n, { type InitOptions } from 'i18next'
import { initReactI18next } from 'react-i18next'
import arAssetDetails from './locales/ar/asset-details.json'
import arAssetForm from './locales/ar/asset-form.json'
import arAssets from './locales/ar/assets.json'
import arAssetsLocation from './locales/ar/assets-location.json'
import arAssistant from './locales/ar/assistant.json'
import arAuth from './locales/ar/auth.json'
import arCategories from './locales/ar/categories.json'
import arCommon from './locales/ar/common.json'
import arDashboard from './locales/ar/dashboard.json'
import arMap from './locales/ar/map.json'
import arMapPage from './locales/ar/map-page.json'
import arShell from './locales/ar/shell.json'
import arUsers from './locales/ar/users.json'
import arValidation from './locales/ar/validation.json'
import enAssetDetails from './locales/en/asset-details.json'
import enAssetForm from './locales/en/asset-form.json'
import enAssets from './locales/en/assets.json'
import enAssetsLocation from './locales/en/assets-location.json'
import enAssistant from './locales/en/assistant.json'
import enAuth from './locales/en/auth.json'
import enCategories from './locales/en/categories.json'
import enCommon from './locales/en/common.json'
import enDashboard from './locales/en/dashboard.json'
import enMap from './locales/en/map.json'
import enMapPage from './locales/en/map-page.json'
import enShell from './locales/en/shell.json'
import enUsers from './locales/en/users.json'
import enValidation from './locales/en/validation.json'

/**
 * Arabic is the product default (PRD-004); English is the only other supported
 * locale. Feature tasks add their own namespace under locales/{ar,en}/.
 */
export const SUPPORTED_LANGUAGES = ['ar', 'en'] as const
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number]

export const DEFAULT_LANGUAGE: SupportedLanguage = 'ar'
export const LANGUAGE_STORAGE_KEY = 'geowathiq.lang'
export const DEFAULT_NAMESPACE = 'common'

export const resources = {
  ar: {
    common: arCommon,
    auth: arAuth,
    categories: arCategories,
    assets: arAssets,
    'asset-details': arAssetDetails,
    'asset-form': arAssetForm,
    'assets-location': arAssetsLocation,
    map: arMap,
    'map-page': arMapPage,
    dashboard: arDashboard,
    shell: arShell,
    users: arUsers,
    validation: arValidation,
    assistant: arAssistant,
  },
  en: {
    common: enCommon,
    auth: enAuth,
    categories: enCategories,
    assets: enAssets,
    'asset-details': enAssetDetails,
    'asset-form': enAssetForm,
    'assets-location': enAssetsLocation,
    map: enMap,
    'map-page': enMapPage,
    dashboard: enDashboard,
    shell: enShell,
    users: enUsers,
    validation: enValidation,
    assistant: enAssistant,
  },
} as const

export function isSupportedLanguage(
  value: unknown,
): value is SupportedLanguage {
  return (
    typeof value === 'string' &&
    (SUPPORTED_LANGUAGES as readonly string[]).includes(value)
  )
}

export function normalizeLanguage(
  language: string | undefined,
): SupportedLanguage {
  const base = language?.split('-')[0]
  return isSupportedLanguage(base) ? base : DEFAULT_LANGUAGE
}

function readStoredLanguage(): SupportedLanguage | null {
  if (typeof window === 'undefined') {
    return null
  }

  try {
    const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY)
    return isSupportedLanguage(stored) ? stored : null
  } catch {
    // Private mode or blocked storage: fall back to the default language.
    return null
  }
}

function writeStoredLanguage(language: SupportedLanguage): void {
  if (typeof window === 'undefined') {
    return
  }

  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language)
  } catch {
    // The language still changes for this visit even if it cannot be saved.
  }
}

/**
 * Applies lang/dir to the document root and refreshes the localized title
 * (How step 2). The document is the single place direction is switched.
 */
export function applyDocumentLanguage(language: string | undefined): void {
  const next = normalizeLanguage(language)

  if (typeof document !== 'undefined') {
    document.documentElement.lang = next
    document.documentElement.dir = next === 'ar' ? 'rtl' : 'ltr'
    document.title = i18n.t('app.title', { ns: DEFAULT_NAMESPACE })
  }
}

export function getCurrentLanguage(): SupportedLanguage {
  return normalizeLanguage(i18n.language)
}

export function setLanguage(language: SupportedLanguage): void {
  void i18n.changeLanguage(language)
}

const initialLanguage = readStoredLanguage() ?? DEFAULT_LANGUAGE

i18n.on('languageChanged', (language) => {
  const next = normalizeLanguage(language)
  writeStoredLanguage(next)
  applyDocumentLanguage(next)
})

void i18n.use(initReactI18next).init({
  resources,
  lng: initialLanguage,
  fallbackLng: DEFAULT_LANGUAGE,
  supportedLngs: [...SUPPORTED_LANGUAGES],
  defaultNS: DEFAULT_NAMESPACE,
  ns: [
    DEFAULT_NAMESPACE,
    'auth',
    'categories',
    'assets',
    'asset-details',
    'asset-form',
    'assets-location',
    'map',
    'map-page',
    'dashboard',
    'shell',
    'users',
    'validation',
    'assistant',
  ],
  interpolation: { escapeValue: false },
  // Bundled resources: initialize synchronously so the first render and the
  // document direction already use the saved/default language.
  initAsync: false,
  react: { useSuspense: false },
} satisfies InitOptions)

applyDocumentLanguage(initialLanguage)

export { i18n }
