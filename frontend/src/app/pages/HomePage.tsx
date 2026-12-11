import { ArrowRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useSessionStore } from '@/shared/stores/session.store'
import { Badge } from '@/shared/ui/badge'
import { roleLabelKey, visibleNavigation } from '../layouts/navigation'

/**
 * Signed-in home: welcome, the user's role, and links to the sections the role
 * may open (How step 3, PRD-008).
 */
export function HomePage() {
  const { t } = useTranslation('common')
  const user = useSessionStore((state) => state.user)
  const items = visibleNavigation(user?.role).filter(
    (item) => item.key !== 'home',
  )

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t('home.title')}</h1>
        <p className="text-muted-foreground">
          {t('home.welcome', { name: user?.name ?? '' })}
        </p>
      </header>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-medium text-muted-foreground">
          {t('home.roleTitle')}
        </h2>
        <Badge variant="secondary" className="w-fit">
          {t(roleLabelKey(user?.role))}
        </Badge>
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="home-sections">
        <h2 id="home-sections" className="text-lg font-medium">
          {t('home.sectionsTitle')}
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {items.map(({ key, to, icon: Icon }) => (
            <Link
              key={key}
              to={to}
              className="group flex min-h-[var(--layout-touch-target-min)] items-center gap-3 rounded-[var(--radius-md)] border bg-[var(--card-bg)] px-4 py-3 text-[var(--color-text-primary)] no-underline transition-colors duration-fast hover:border-[var(--color-border-strong)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-text-primary)]"
            >
              <span className="flex size-9 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-surface-muted)] text-[var(--color-action-primary)]">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span className="font-medium">{t(`shell.nav.${key}`)}</span>
              <ArrowRight
                className="ms-auto size-4 text-muted-foreground rtl:-scale-x-100"
                aria-hidden="true"
              />
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
