import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import indexHtml from '../../../index.html?raw'

const LANGUAGE_STORAGE_KEY = 'geowathiq.lang'

async function importConfig() {
  vi.resetModules()
  return import('./config')
}

describe('i18n configuration', () => {
  beforeEach(() => {
    window.localStorage.clear()
    vi.resetModules()
  })

  afterEach(() => {
    window.localStorage.clear()
    document.documentElement.lang = ''
    document.documentElement.dir = ''
  })

  it('defaults to Arabic RTL when no preference is saved', async () => {
    const { i18n } = await importConfig()

    expect(i18n.language).toBe('ar')
    expect(document.documentElement.lang).toBe('ar')
    expect(document.documentElement.dir).toBe('rtl')
    expect(document.title).toBe('جيو واثق')
    expect(indexHtml).toContain('<html lang="ar" dir="rtl">')
  })

  it('switches to English LTR and persists the choice across a reload', async () => {
    const first = await importConfig()
    await first.i18n.changeLanguage('en')

    expect(first.i18n.language).toBe('en')
    expect(document.documentElement.lang).toBe('en')
    expect(document.documentElement.dir).toBe('ltr')
    expect(document.title).toBe('GeoWathiq')
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('en')

    const reloaded = await importConfig()

    expect(reloaded.i18n.language).toBe('en')
    expect(document.documentElement.lang).toBe('en')
    expect(document.documentElement.dir).toBe('ltr')
    expect(reloaded.i18n.t('status.maintenance', { ns: 'common' })).toBe(
      'Needs maintenance',
    )

    await reloaded.i18n.changeLanguage('ar')

    expect(document.documentElement.lang).toBe('ar')
    expect(document.documentElement.dir).toBe('rtl')
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('ar')
    expect(reloaded.i18n.t('status.maintenance', { ns: 'common' })).toBe(
      'يحتاج إلى صيانة',
    )
  })

  it('falls back to Arabic when the stored preference is unsupported', async () => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, 'fr')

    const { i18n } = await importConfig()

    expect(i18n.language).toBe('ar')
    expect(document.documentElement.dir).toBe('rtl')
  })

  it('keeps the shared i18n entry point exports working', async () => {
    const entry = await import('./index')

    expect(entry.LANGUAGE_STORAGE_KEY).toBe('geowathiq.lang')
    expect(entry.DEFAULT_LANGUAGE).toBe('ar')
    expect(entry.getCurrentLanguage()).toBe('ar')
    expect(typeof entry.setLanguage).toBe('function')
  })
})
