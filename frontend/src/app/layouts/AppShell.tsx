import { TopbarUserMenu } from './TopbarUserMenu'
import { useCompactNavigation } from './useCompactNavigation'
import { type ComponentProps, type ReactNode } from 'react'
import { ShieldCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, Outlet } from 'react-router'
import { LanguageSwitch } from '@/shared/components/layout/LanguageSwitch'
import { PageHeader } from '@/shared/components/page-header'
import { AppShellNavigation, CompactNavigation } from './AppShellNavigation'
import { useSessionStore } from '@/shared/stores/session.store'
import { visibleNavigation } from './navigation'

export interface AppShellProps {
  /** Current signed-in role; falls back to the session store. */
  role?: string
  /** Page content; falls back to the router `<Outlet />`. */
  children?: ReactNode
  /** Shared page header slots (back, title/subtitle, primary action). */
  pageHeader?: ComponentProps<typeof PageHeader>
}

/**
 * Authenticated responsive shell aligned with the approved prototype under
 * DS-040: fixed topbar with brand, language switch, account menu;
 * adaptive role-filtered navigation; main-only scrolling
 * (PRD-004, PRD-005, PRD-037, DS-025, DS-030, DS-031).
 */
export function AppShell({
  role: roleProp,
  children,
  pageHeader,
}: AppShellProps = {}) {
  const { t } = useTranslation('shell')
  const { t: tCommon } = useTranslation('common')
  const sessionRole = useSessionStore((state) => state.user?.role)
  const role = roleProp ?? sessionRole
  const compact = useCompactNavigation()
  const items = visibleNavigation(role)
  const content = children ?? <Outlet />
  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-[var(--z-toast)] focus:rounded-[var(--radius-sm)] focus:bg-[var(--color-surface-default)] focus:px-3 focus:py-2 focus:text-sm focus:font-medium"
      >
        {t('skipToContent')}
      </a>

      <header className="z-[var(--shell-topbar-z)] flex h-[var(--shell-topbar-height)] shrink-0 items-center justify-between gap-[var(--shell-topbar-gap)] border-b border-[var(--shell-topbar-border)] bg-[var(--shell-topbar-bg)] px-[var(--shell-topbar-padding-inline)] max-mobile:px-[10px]">
        <div className="flex min-w-0 items-center gap-[var(--shell-group-gap)]">
          {compact && <CompactNavigation items={items} />}
          <Link
            to="/"
            className="flex min-w-0 items-center gap-[var(--shell-brand-gap)] text-[length:var(--shell-brand-size)] font-bold text-[var(--color-text-primary)] no-underline hover:text-[var(--color-text-primary)]"
          >
            <span className="inline-grid size-[var(--shell-brand-logo-size)] shrink-0 place-items-center rounded-[var(--shell-brand-logo-radius)] border border-[var(--shell-brand-logo-border)] bg-[var(--shell-brand-logo-bg)] text-[var(--shell-brand-logo-fg)]">
              <ShieldCheck
                className="size-[var(--icon-size-md)]"
                strokeWidth={1.8}
                aria-hidden="true"
              />
            </span>
            <span className="min-w-0 text-start">
              <span className="block truncate">{tCommon('app.title')}</span>
              <small className="block truncate text-[length:var(--shell-brand-sublabel-size)] font-normal leading-[var(--shell-brand-sublabel-line-height)] text-[var(--shell-brand-sublabel-fg)] max-mobile:hidden">
                {t('brand.sublabel')}
              </small>
            </span>
          </Link>
        </div>

        <div className="flex shrink-0 items-center gap-[var(--shell-group-gap)]">
          <LanguageSwitch />

          <TopbarUserMenu />
        </div>
      </header>

      <div className="flex min-h-0 min-w-0 flex-1">
        {!compact && <AppShellNavigation items={items} />}

        <main
          id="main-content"
          className="custom-scrollbar relative flex min-w-0 flex-1 flex-col overflow-y-auto overscroll-contain p-[var(--shell-main-padding)] max-mobile:p-[var(--shell-main-padding-mobile)]"
          tabIndex={0}
        >
          <div className="mx-auto flex min-h-fit has-[[data-slot=assistant-page]]:min-h-0 w-full min-w-0 max-w-[var(--shell-main-inner-max)] flex-1 flex-col gap-6">
            {pageHeader ? (
              <PageHeader
                {...pageHeader}
                backLabel={
                  pageHeader.backTo
                    ? (pageHeader.backLabel ?? t('pageHeader.back'))
                    : pageHeader.backLabel
                }
              />
            ) : null}
            {content}
          </div>
        </main>
      </div>
    </div>
  )
}
