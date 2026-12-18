import { ShieldAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert'
import { Button } from '@/shared/ui/button'

/**
 * Localized not-authorized view for a 403 from the assets API (PRD-007,
 * TASK-016). Features cannot import the app guard, so this mirrors the shared
 * copy and leaves the session signed in.
 */
export function AssetNotAuthorizedView() {
  const { t } = useTranslation('auth')

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <Alert variant="error">
        <ShieldAlert aria-hidden="true" />
        <AlertTitle>
          <h1 className="text-lg font-semibold">{t('unauthorized.title')}</h1>
        </AlertTitle>
        <AlertDescription>{t('unauthorized.message')}</AlertDescription>
      </Alert>
      <Button asChild variant="outline" className="self-start">
        <Link to="/">{t('unauthorized.back')}</Link>
      </Button>
    </div>
  )
}
