import { i18n, normalizeLanguage, type SupportedLanguage } from './config'

/**
 * Locale tags that keep Western digits (0-9) in both languages (DS-020).
 * ar-SA carries the Saudi date/number conventions; the -u-nu-latn extension
 * forces the Latin numbering system.
 */
export const INTL_LOCALES: Record<SupportedLanguage, string> = {
  ar: 'ar-SA-u-nu-latn',
  en: 'en-GB',
}

/** All displayed dates use Riyadh time and the Gregorian calendar (PRD-042). */
export const RIYADH_TIME_ZONE = 'Asia/Riyadh'

const BIDI_CONTROL_CHARACTERS =
  /[\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]/g

function resolveLocale(language?: string): string {
  return INTL_LOCALES[normalizeLanguage(language ?? i18n.language)]
}

function resolveDate(value: Date | string | number): Date {
  return value instanceof Date ? value : new Date(value)
}

/**
 * Removes invisible bidi control characters so formatted dates and times stay
 * plain, predictable tokens when embedded in RTL text.
 */
export function stripBidiControls(value: string): string {
  return value.replace(BIDI_CONTROL_CHARACTERS, '')
}

function partsToMap(parts: Intl.DateTimeFormatPart[]): Map<string, string> {
  const map = new Map<string, string>()

  for (const part of parts) {
    if (part.type !== 'literal') {
      map.set(part.type, part.value)
    }
  }

  return map
}

function formatRiyadhDateParts(
  date: Date,
  locale: string,
): Map<string, string> {
  const formatter = new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    calendar: 'gregory',
    numberingSystem: 'latn',
    timeZone: RIYADH_TIME_ZONE,
  })

  return partsToMap(formatter.formatToParts(date))
}

function formatRiyadhTimeParts(date: Date): Map<string, string> {
  // en-GB with hour12 disabled is a stable source for Western HH:mm digits.
  const formatter = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    numberingSystem: 'latn',
    timeZone: RIYADH_TIME_ZONE,
  })

  return partsToMap(formatter.formatToParts(date))
}

export function formatNumber(
  value: number,
  options?: Intl.NumberFormatOptions,
  language?: string,
): string {
  return new Intl.NumberFormat(resolveLocale(language), options).format(value)
}

/**
 * Formats a date as Gregorian `DD/MM/YYYY` in Asia/Riyadh with Western digits
 * (PRD-042, DS-020). Callers that pass extra options get the Intl result with
 * bidi control characters stripped.
 */
export function formatDate(
  value: Date | string | number,
  options?: Intl.DateTimeFormatOptions,
  language?: string,
): string {
  const date = resolveDate(value)
  const locale = resolveLocale(language)

  if (options && Object.keys(options).length > 0) {
    return stripBidiControls(
      new Intl.DateTimeFormat(locale, {
        calendar: 'gregory',
        numberingSystem: 'latn',
        timeZone: RIYADH_TIME_ZONE,
        ...options,
      }).format(date),
    )
  }

  const parts = formatRiyadhDateParts(date, locale)
  return `${parts.get('day')}/${parts.get('month')}/${parts.get('year')}`
}

/**
 * Formats a timestamp as `DD/MM/YYYY HH:mm` in Asia/Riyadh with Western digits.
 */
export function formatDateTime(
  value: Date | string | number,
  options?: Intl.DateTimeFormatOptions,
  language?: string,
): string {
  const date = resolveDate(value)

  if (options && Object.keys(options).length > 0) {
    return stripBidiControls(
      new Intl.DateTimeFormat(resolveLocale(language), {
        calendar: 'gregory',
        numberingSystem: 'latn',
        timeZone: RIYADH_TIME_ZONE,
        ...options,
      }).format(date),
    )
  }

  const dateParts = formatRiyadhDateParts(date, resolveLocale(language))
  const timeParts = formatRiyadhTimeParts(date)

  return `${dateParts.get('day')}/${dateParts.get('month')}/${dateParts.get('year')} ${timeParts.get('hour')}:${timeParts.get('minute')}`
}

/**
 * Converts Arabic-Indic digits to Western digits. The API owns the asset
 * number format (DB-002); the UI only guarantees that it always displays
 * 0-9 (DS-020).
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
