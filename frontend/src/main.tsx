import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import './styles/theme.css'
import './styles/globals.css'
import { AppProviders } from './app/providers'
import { LanguageSwitch } from './shared/components/language-switch'
import { apiClient } from './shared/lib/api/client'
import {
  formatAssetNumber,
  formatDate,
  formatNumber,
} from './shared/i18n/formatters'

export function Placeholder() {
  const queryClient = useQueryClient()
  const { t } = useTranslation()

  return (
    <main className="flex min-h-screen flex-col gap-4 p-6">
      <div className="flex items-center justify-between gap-4">
        <h1>{t('placeholder.title')}</h1>
        <LanguageSwitch />
      </div>
      <p>{t('placeholder.ready')}</p>
      <p>
        {t('placeholder.apiClient', {
          status: apiClient.defaults.baseURL
            ? t('placeholder.yes')
            : t('placeholder.no'),
        })}
      </p>
      <p>
        {t('placeholder.queryCache', {
          status: queryClient ? t('placeholder.yes') : t('placeholder.no'),
        })}
      </p>
      <p>
        {t('placeholder.sampleDate')}{' '}
        <time dateTime="2026-12-11">{formatDate('2026-12-11')}</time>
      </p>
      <p>
        {t('placeholder.sampleCount')} {formatNumber(1234)}
      </p>
      <p>
        {t('placeholder.sampleAssetNumber')}{' '}
        <bdi dir="ltr" className="font-mono tabular-nums">
          {formatAssetNumber('AST-000123')}
        </bdi>
      </p>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProviders>
      <Placeholder />
    </AppProviders>
  </StrictMode>,
)
