import { Languages } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  getCurrentLanguage,
  isSupportedLanguage,
  setLanguage,
  SUPPORTED_LANGUAGES,
  type SupportedLanguage,
} from '@/shared/i18n'
import { Button } from '@/shared/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu'

/*
 * Each option is labelled in its own language (DS-016, DS-018); only the
 * label follows that language's direction, never the surrounding layout.
 */
const LANGUAGE_NAMES: Record<SupportedLanguage, string> = {
  ar: 'العربية',
  en: 'English',
}

export function LanguageSwitch({ className }: { className?: string }) {
  // The active language comes from the i18n singleton, not from props, so the
  // React Compiler must re-evaluate it on every language change.
  'use no memo'
  const { t } = useTranslation()
  const currentLanguage = getCurrentLanguage()

  return (
    <DropdownMenu dir={currentLanguage === 'ar' ? 'rtl' : 'ltr'}>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className={className}
          aria-label={t('language.change')}
        >
          <Languages aria-hidden="true" className="size-4" />
          <span
            lang={currentLanguage}
            dir={currentLanguage === 'ar' ? 'rtl' : 'ltr'}
          >
            {LANGUAGE_NAMES[currentLanguage]}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-40">
        <DropdownMenuLabel>{t('language.label')}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup
          value={currentLanguage}
          onValueChange={(value) => {
            if (isSupportedLanguage(value)) {
              setLanguage(value)
            }
          }}
        >
          {SUPPORTED_LANGUAGES.map((language) => (
            <DropdownMenuRadioItem key={language} value={language}>
              <span lang={language} dir={language === 'ar' ? 'rtl' : 'ltr'}>
                {LANGUAGE_NAMES[language]}
              </span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
