import type { ReactNode } from 'react'
import { I18nextProvider, useTranslation } from 'react-i18next'
import { QueryClientProvider } from '@tanstack/react-query'
import { Direction } from 'radix-ui'
import { i18n, normalizeLanguage } from '../shared/i18n'
import { queryClient } from '../shared/lib/query/query-client'
import { Toaster } from '../shared/ui/sonner'
import { TOOLTIP_DELAY_DURATION, TooltipProvider } from '../shared/ui/tooltip'

interface AppProvidersProps {
  children: ReactNode
}

/**
 * Keeps every Radix primitive (Select, DropdownMenu, Dialog, ...) in the same
 * direction as the active language (PRD-004, DS-018). Radix does not read the
 * document `dir`, so the direction must come from this provider and re-render
 * when the language changes.
 */
function AppDirection({ children }: { children: ReactNode }) {
  const { i18n: activeI18n } = useTranslation()
  const dir = normalizeLanguage(activeI18n.language) === 'ar' ? 'rtl' : 'ltr'

  return (
    <Direction.DirectionProvider dir={dir}>
      {children}
    </Direction.DirectionProvider>
  )
}

function AppToaster() {
  const { t, i18n: activeI18n } = useTranslation('common')
  const dir = normalizeLanguage(activeI18n.language) === 'ar' ? 'rtl' : 'ltr'

  return (
    <Toaster
      dir={dir}
      position={dir === 'rtl' ? 'bottom-left' : 'bottom-right'}
      closeButtonAriaLabel={t('toast.dismiss')}
      containerAriaLabel={t('toast.region')}
    />
  )
}

export function AppProviders({ children }: AppProvidersProps) {
  return (
    <I18nextProvider i18n={i18n}>
      <AppDirection>
        <QueryClientProvider client={queryClient}>
          <TooltipProvider delayDuration={TOOLTIP_DELAY_DURATION}>
            {children}
            <AppToaster />
          </TooltipProvider>
        </QueryClientProvider>
      </AppDirection>
    </I18nextProvider>
  )
}
