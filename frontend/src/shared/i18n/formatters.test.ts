import { afterEach, describe, expect, it } from 'vitest'
import { i18n, type SupportedLanguage } from './config'
import {
  formatAssetNumber,
  formatDate,
  formatDateTime,
  formatNumber,
  INTL_LOCALES,
  RIYADH_TIME_ZONE,
  stripBidiControls,
  toWesternDigits,
} from './formatters'

const UTC_NEW_YEAR = '2025-12-31T21:00:00Z'

describe('shared formatters', () => {
  afterEach(async () => {
    await i18n.changeLanguage('ar')
  })

  it('formats the UTC New Year boundary in Asia/Riyadh as 01/01/2026 with Western digits in both languages', async () => {
    for (const language of [
      'ar',
      'en',
    ] as const satisfies readonly SupportedLanguage[]) {
      await i18n.changeLanguage(language)

      const formatted = formatDate(UTC_NEW_YEAR)

      expect(formatted).toBe('01/01/2026')
      expect(formatted).toMatch(/^[0-9/]+$/)
      expect(formatDate(UTC_NEW_YEAR, undefined, language)).toBe('01/01/2026')
    }
  })

  it('keeps the previous day just before the Riyadh midnight boundary', async () => {
    await i18n.changeLanguage('en')

    expect(formatDate('2025-12-31T20:59:59Z')).toBe('31/12/2025')
  })

  it('formats date-time values in Riyadh time with Western digits', async () => {
    await i18n.changeLanguage('ar')
    expect(formatDateTime(UTC_NEW_YEAR)).toBe('01/01/2026 00:00')

    await i18n.changeLanguage('en')
    expect(formatDateTime(UTC_NEW_YEAR)).toBe('01/01/2026 00:00')
  })

  it('strips bidi control characters from option-based date formats', async () => {
    await i18n.changeLanguage('ar')

    const formatted = formatDate(UTC_NEW_YEAR, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    })

    expect(formatted).not.toMatch(
      /[\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]/,
    )
    expect(formatted).toContain('2026')
  })

  it('formats numbers with Western digits and exposes the Riyadh locale constants', async () => {
    expect(RIYADH_TIME_ZONE).toBe('Asia/Riyadh')
    expect(INTL_LOCALES.ar).toContain('latn')

    await i18n.changeLanguage('ar')

    expect(formatNumber(1234, { useGrouping: false })).toBe('1234')
    expect(formatNumber(12345)).toMatch(/^[0-9,]+$/)
  })

  it('converts Arabic-Indic digits and keeps asset numbers Western', () => {
    expect(toWesternDigits('٠١٢٣٤٥٦٧٨٩')).toBe('0123456789')
    expect(toWesternDigits('۰۱۲۳۴۵۶۷۸۹')).toBe('0123456789')
    expect(formatAssetNumber('أصل-١٢٣')).toBe('أصل-123')
    expect(stripBidiControls('01\u200f/01\u200f/2026')).toBe('01/01/2026')
  })
})
