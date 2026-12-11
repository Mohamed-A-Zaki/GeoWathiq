import { useTranslation } from 'react-i18next'
import { LanguageSwitch } from '@/shared/components/language-switch'
import { useSessionStore } from '@/shared/stores/session.store'

/**
 * Temporary protected landing page. The responsive shell and role-filtered
 * navigation arrive in TASK-015.
 */
export function HomePage() {
  const { t } = useTranslation(['auth', 'common'])
  const user = useSessionStore((state) => state.user)

  return (
    <main className="flex min-h-screen flex-col gap-6 p-6">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-semibold">{t('common:app.title')}</h1>
        <LanguageSwitch />
      </header>
      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-medium">{t('auth:home.title')}</h2>
        {user ? (
          <p className="text-muted-foreground">
            {t('auth:home.welcome', { name: user.name })}
          </p>
        ) : null}
      </section>
    </main>
  )
}
