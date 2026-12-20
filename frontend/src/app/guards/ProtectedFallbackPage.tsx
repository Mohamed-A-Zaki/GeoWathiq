import { useTranslation } from 'react-i18next'
import { Card, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card'

/**
 * Localized placeholder inside the authenticated shell for unmatched or
 * not-yet-implemented paths, including `/` until the dashboard route manifest
 * is registered by its feature task.
 */
export function ProtectedFallbackPage() {
  const { t } = useTranslation('auth')

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1 className="text-lg font-semibold">{t('fallback.title')}</h1>
        </CardTitle>
        <CardDescription>{t('fallback.message')}</CardDescription>
      </CardHeader>
    </Card>
  )
}
