import { Languages } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useDirection } from '@/shared/hooks/useDirection'
import {
  getCurrentLanguage,
  setLanguage,
  type SupportedLanguage,
} from '@/shared/i18n'
import { Button } from '@/shared/ui/button'

/*
 * Each language is labelled in its own language (DS-016, DS-018); only the
 * label follows that language's direction, never the surrounding layout.
 */
const LANGUAGE_NAMES: Record<SupportedLanguage, string> = {
  ar: 'العربية',
  en: 'English',
}

interface LanguageSwitchProps {
  className?: string
}

/**
 * Single target-language toggle (PRD-004, DS-031). The button shows the
 * language it will switch to, labelled in that language, while its accessible
 * name is localized in the active language.
 */
export function LanguageSwitch({ className }: LanguageSwitchProps) {
  // The active language comes from the i18n singleton, not from props, so the
  // React Compiler must re-evaluate it on every language change.
  'use no memo'
  const { t } = useTranslation('shell')
  const currentDirection = useDirection()
  const currentLanguage = getCurrentLanguage()
  const targetLanguage: SupportedLanguage =
    currentDirection === 'rtl' ? 'en' : 'ar'
  const targetDirection = currentDirection === 'rtl' ? 'ltr' : 'rtl'

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className={className}
      aria-label={t('language.switchTo')}
      data-current-language={currentLanguage}
      onClick={() => setLanguage(targetLanguage)}
    >
      <Languages aria-hidden="true" className="size-4" />
      <bdi
        lang={targetLanguage}
        dir={targetDirection}
        className="[unicode-bidi:isolate]"
      >
        {LANGUAGE_NAMES[targetLanguage]}
      </bdi>
    </Button>
  )
}
