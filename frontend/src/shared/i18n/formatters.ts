import { i18n, normalizeLanguage, type SupportedLanguage } from './index'

/**
 * Locale tags that keep Western digits (0-9) in both languages (DS-020).
 * ar-SA carries the Saudi date/number conventions; the -u-nu-latn extension
 * forces the Latin numbering system.
 */
export const INTL_LOCALES: Record<SupportedLanguage, string> = {
  ar: 'ar-SA-u-nu-latn',
  en: 'en-GB',
}

function resolveLocale(language?: string): string {
  return INTL_LOCALES[normalizeLanguage(language ?? i18n.language)]
}

export function formatNumber(
  value: number,
  options?: Intl.NumberFormatOptions,
  language?: string,
): string {
  return new Intl.NumberFormat(resolveLocale(language), options).format(value)
}

export function formatDate(
  value: Date | string | number,
  options?: Intl.DateTimeFormatOptions,
  language?: string,
): string {
  const date = value instanceof Date ? value : new Date(value)
  return new Intl.DateTimeFormat(resolveLocale(language), {
    dateStyle: 'medium',
    ...options,
  }).format(date)
}

export function formatDateTime(
  value: Date | string | number,
  options?: Intl.DateTimeFormatOptions,
  language?: string,
): string {
  const date = value instanceof Date ? value : new Date(value)
  return new Intl.DateTimeFormat(resolveLocale(language), {
    dateStyle: 'medium',
    timeStyle: 'short',
    ...options,
  }).format(date)
}

/**
 * Converts Arabic-Indic digits to Western digits. The API owns the asset
 * number format (DB-002); the UI only guarantees that it always displays
 * 0-9 and that the caller renders it as an isolated LTR token (DS-020).
 */
export function toWesternDigits(value: string): string {
  return value.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (digit) => {
    const code = digit.charCodeAt(0)
    const offset = code >= 0x06f0 ? 0x06f0 : 0x0660
    return String.fromCharCode(0x30 + (code - offset))
  })
}

export function formatAssetNumber(assetNumber: string): string {
  return toWesternDigits(assetNumber)
}
