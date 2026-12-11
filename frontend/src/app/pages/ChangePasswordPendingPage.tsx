import { useTranslation } from 'react-i18next'
import { LanguageSwitch } from '@/shared/components/language-switch'
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert'

/**
 * Route target for must-change users until the forced-change screen is built
 * in TASK-016. It keeps the redirect loop-free without implementing the form.
 */
export function ChangePasswordPendingPage() {
  const { t } = useTranslation('auth')

  return (
    <main className="flex min-h-screen flex-col">
      <header className="flex justify-end p-4">
        <LanguageSwitch />
      </header>
      <div className="flex flex-1 items-start justify-center px-4 pb-16 sm:items-center">
        <Alert variant="warning" className="max-w-md">
          <AlertTitle>{t('changePassword.pendingTitle')}</AlertTitle>
          <AlertDescription>
            {t('changePassword.pendingMessage')}
          </AlertDescription>
        </Alert>
      </div>
    </main>
  )
}
