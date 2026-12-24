import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import indexHtml from '../../../index.html?raw'
import arAssistant from './locales/ar/assistant.json'
import enAssistant from './locales/en/assistant.json'

const LANGUAGE_STORAGE_KEY = 'geowathiq.lang'

type LocaleTree = { [key: string]: string | LocaleTree }

function flattenLocale(tree: LocaleTree, prefix = ''): Record<string, string> {
  return Object.entries(tree).reduce<Record<string, string>>(
    (flat, [key, value]) => {
      const path = prefix ? `${prefix}.${key}` : key
      if (typeof value === 'string') {
        flat[path] = value
      } else {
        Object.assign(flat, flattenLocale(value, path))
      }
      return flat
    },
    {},
  )
}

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

describe('assistant namespace', () => {
  const arFlat = flattenLocale(arAssistant as LocaleTree)
  const enFlat = flattenLocale(enAssistant as LocaleTree)
  const arKeys = Object.keys(arFlat).sort()
  const enKeys = Object.keys(enFlat).sort()

  it('has identical, non-empty Arabic and English keys', () => {
    expect(arKeys).toEqual(enKeys)
    expect(arKeys.length).toBeGreaterThan(0)

    for (const key of arKeys) {
      expect(arFlat[key].trim().length).toBeGreaterThan(0)
      expect(enFlat[key].trim().length).toBeGreaterThan(0)
    }
  })

  it('covers the fixed assistant interface copy and states', () => {
    const requiredKeys = [
      'title',
      'sidebarLabel',
      'chats.newChat',
      'chats.rename',
      'chats.delete',
      'chats.countLabel',
      'chats.emptyTitle',
      'chats.emptyDescription',
      'chats.actions',
      'chats.trigger',
      'chats.sheetTitle',
      'rename.title',
      'rename.counter',
      'rename.emptyError',
      'rename.maxLengthError',
      'deleteDialog.title',
      'deleteDialog.description',
      'deleteDialog.confirm',
      'thread.assistantLabel',
      'thread.userLabel',
      'thread.emptyTitle',
      'thread.emptyDescription',
      'thread.readOnlyNote',
      'thread.loadError',
      'thread.retry',
      'conversationUnavailable.title',
      'conversationUnavailable.description',
      'composer.placeholder',
      'composer.send',
      'composer.hint',
      'composer.streamingStatus',
      'composer.blankError',
      'pendingAction.labels.heading',
      'pendingAction.actions.confirm',
      'pendingAction.actions.cancel',
      'pendingAction.statuses.pending',
      'pendingAction.statuses.executed',
      'pendingAction.statuses.failed',
      'pendingAction.statuses.cancelled',
      'pendingAction.statuses.superseded',
      'pendingAction.statuses.expired',
      'pendingAction.messages.expired',
      'pendingAction.messages.error',
      'pendingAction.messages.confirmError',
      'pendingAction.messages.cancelError',
      'memory.button',
      'memory.title',
      'memory.description',
      'memory.emptyTitle',
      'memory.emptyDescription',
      'memory.clear',
      'memory.clearConfirmTitle',
      'memory.clearConfirmDescription',
      'memory.clearConfirm',
      'memory.clearSuccessToast',
      'memory.clearError',
      'memory.retry',
      'errors.modelUnavailable',
      'errors.turnError',
      'errors.generic',
      'errors.retry',
      'roleRefusal.writeNotAllowed',
      'roleRefusal.readOnlyNotice',
    ]
    for (const key of requiredKeys) {
      expect(arFlat).toHaveProperty(key)
      expect(enFlat).toHaveProperty(key)
    }

    expect(arFlat.title).toBe('المساعد الذكي')
    expect(enFlat.title).toBe('AI assistant')
    expect(arFlat.sidebarLabel).toBe('المساعد الذكي')
    expect(enFlat.sidebarLabel).toBe('AI assistant')
    expect(enFlat['composer.streamingStatus']).toBe('Assistant is replying...')
    expect(arFlat['composer.streamingStatus']).toBe('المساعد يرد الآن...')
  })

  it('registers the assistant namespace and resolves keys in both languages', async () => {
    const { i18n, resources } = await importConfig()

    expect(typeof resources.ar.assistant).toBe('object')
    expect(typeof resources.en.assistant).toBe('object')
    expect(i18n.options.ns).toContain('assistant')

    expect(i18n.t('assistant:title')).toBe('المساعد الذكي')
    expect(i18n.t('assistant:composer.streamingStatus')).toBe(
      'المساعد يرد الآن...',
    )

    await i18n.changeLanguage('en')

    expect(i18n.t('assistant:title')).toBe('AI assistant')
    expect(i18n.t('assistant:composer.streamingStatus')).toBe(
      'Assistant is replying...',
    )
  })
})
