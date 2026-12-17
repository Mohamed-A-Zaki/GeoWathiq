import { useSyncExternalStore } from 'react'
import { getCurrentLanguage, i18n, normalizeLanguage } from '@/shared/i18n'

export type Direction = 'rtl' | 'ltr'

/** Resolves the layout direction for a language tag or the active language. */
export function getDirection(language?: string): Direction {
  const active =
    language === undefined ? getCurrentLanguage() : normalizeLanguage(language)
  return active === 'ar' ? 'rtl' : 'ltr'
}

/** Reports whether a language tag uses right-to-left direction. */
export function isRtlLanguage(language: string): boolean {
  return normalizeLanguage(language) === 'ar'
}

function subscribeToLanguage(onStoreChange: () => void): () => void {
  i18n.on('languageChanged', onStoreChange)
  return () => {
    i18n.off('languageChanged', onStoreChange)
  }
}

function getDirectionSnapshot(): Direction {
  return getDirection()
}

function getServerDirectionSnapshot(): Direction {
  return 'rtl'
}

/**
 * Active page direction (DS-018, DS-031). Re-renders when the language
 * changes, including components that read direction outside i18next's `t`.
 */
export function useDirection(): Direction {
  return useSyncExternalStore(
    subscribeToLanguage,
    getDirectionSnapshot,
    getServerDirectionSnapshot,
  )
}

export function useIsRtl(): boolean {
  return useDirection() === 'rtl'
}
