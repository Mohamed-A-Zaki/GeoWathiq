import { ShieldAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { LanguageSwitch } from '@/shared/components/language-switch'
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert'

/**
 * PRD-007: an authenticated user blocked by authorization sees a clear
 * "not authorized" message and stays signed in (the session is not cleared).
 */
export function UnauthorizedPage() {
  const { t } = useTranslation('auth')

  return (
    <main className="flex min-h-screen flex-col">
      <header className="flex justify-end p-4">
        <LanguageSwitch />
      </header>
      <div className="flex flex-1 items-start justify-center px-4 pb-16 sm:items-center">
        <div className="flex w-full max-w-md flex-col gap-4">
          <Alert variant="error">
            <ShieldAlert aria-hidden="true" />
            <AlertTitle>
              <h1 className="text-lg font-semibold">
                {t('unauthorized.title')}
              </h1>
            </AlertTitle>
            <AlertDescription>{t('unauthorized.message')}</AlertDescription>
          </Alert>
          <Link
            to="/"
            className="text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            {t('unauthorized.back')}
          </Link>
        </div>
      </div>
    </main>
  )
}
