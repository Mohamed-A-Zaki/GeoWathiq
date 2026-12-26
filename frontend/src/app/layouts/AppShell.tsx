import { type ComponentProps, type ReactNode } from 'react'
import { LogOut, ShieldCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, Outlet, useNavigate } from 'react-router'
import { useSignOut } from '@/features/auth'
import { BidiText } from '@/shared/components/layout/BidiText'
import { LanguageSwitch } from '@/shared/components/layout/LanguageSwitch'
import { PageHeader } from '@/shared/components/page-header'
import { cn } from '@/shared/lib/cn'
import { useSessionStore } from '@/shared/stores/session.store'
import { Button } from '@/shared/ui/button'
import {
  roleLabelKey,
  visibleNavigation,
  type NavigationItem,
} from './navigation'

interface SidebarNavProps {
  items: NavigationItem[]
}

/** Role-filtered links in the persistent sidebar (TASK-030, DS-040). */
function SidebarNav({ items }: SidebarNavProps) {
  const { t } = useTranslation('shell')

  return (
    <nav
      aria-label={t('nav.label')}
      className="flex flex-col gap-[var(--shell-sidebar-gap)]"
    >
      <div className="p-[var(--shell-nav-label-padding)] text-[length:var(--shell-nav-label-size)] text-[var(--shell-nav-label-fg)] tracking-[var(--shell-nav-label-tracking)] max-compact:hidden">
        {t('nav.label')}
      </div>
      {items.map(({ key, to, icon: Icon, labelKey, labelNamespace }) => {
        const label = labelKey
          ? t(labelKey, { ns: labelNamespace })
          : t(`nav.${key}`)

        return (
          <NavLink
            key={key}
            to={to}
            end={to === '/'}
            aria-label={label}
            title={label}
            className={({ isActive }) =>
              cn(
                'touch-hit-area relative flex items-center gap-[var(--shell-nav-item-gap)] rounded-[var(--shell-nav-item-radius)] border p-[var(--shell-nav-item-padding)] text-[length:var(--shell-nav-item-size)] transition-colors duration-fast ease-out max-compact:justify-center max-compact:p-[10px]',
                isActive
                  ? 'border-[var(--shell-nav-item-active-border)] bg-[var(--shell-nav-item-active-bg)] font-semibold text-[var(--shell-nav-item-active-fg)]'
                  : 'border-transparent font-medium text-[var(--shell-nav-item-fg)] hover:bg-[var(--shell-nav-item-hover-bg)] hover:text-[var(--shell-nav-item-hover-fg)]',
              )
            }
          >
            <Icon
              className="size-[var(--icon-size-md)] shrink-0"
              strokeWidth={1.8}
              aria-hidden="true"
            />
            <span className="max-compact:hidden">{label}</span>
          </NavLink>
        )
      })}
    </nav>
  )
}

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
 * DS-040: fixed topbar with brand, language switch, user chip, and logout;
 * role-filtered sidebar rail at compact widths; main-only scrolling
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
  const user = useSessionStore((state) => state.user)
  const role = roleProp ?? sessionRole
  const navigate = useNavigate()
  const signOut = useSignOut()
  const items = visibleNavigation(role)
  const content = children ?? <Outlet />
  const initials = user?.name.trim().slice(0, 2) ?? ''

  function handleSignOut() {
    signOut.mutate(undefined, {
      onSuccess: () => navigate('/login', { replace: true }),
    })
  }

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

          <div
            data-slot="user-chip"
            className="flex items-center gap-[var(--shell-user-chip-gap)] rounded-[var(--radius-full)] border border-[var(--shell-user-chip-border)] bg-[var(--shell-user-chip-bg)] py-[var(--spacing-1)] pe-[var(--spacing-2)] ps-[var(--spacing-1)] max-mobile:hidden"
          >
            <span
              className="inline-grid size-[var(--shell-avatar-size)] shrink-0 place-items-center rounded-[var(--radius-full)] bg-[var(--shell-avatar-bg)] text-[length:var(--shell-avatar-font)] font-bold text-[var(--shell-avatar-fg)]"
              aria-hidden="true"
            >
              {initials}
            </span>
            <span className="flex min-w-0 flex-col">
              <BidiText className="max-w-40 truncate text-[length:var(--shell-user-name-size)] font-semibold leading-[var(--shell-user-name-line-height)]">
                {user?.name}
              </BidiText>
              <span className="truncate text-[length:var(--shell-user-role-size)] leading-[var(--shell-user-role-line-height)] text-[var(--shell-user-role-fg)]">
                {tCommon(roleLabelKey(role))}
              </span>
            </span>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={t('account.signOut')}
            title={t('account.signOut')}
            disabled={signOut.isPending}
            onClick={handleSignOut}
          >
            <LogOut
              aria-hidden="true"
              strokeWidth={1.8}
              className="size-[var(--icon-size-md)] rtl:rotate-180"
            />
          </Button>
        </div>
      </header>

      <div className="flex min-h-0 min-w-0 flex-1">
        <aside className="flex w-[var(--shell-sidebar-width)] shrink-0 flex-col gap-[var(--shell-sidebar-gap)] overflow-y-auto overscroll-contain border-e border-[var(--shell-sidebar-border)] bg-[var(--shell-sidebar-bg)] p-[var(--shell-sidebar-padding)] max-compact:w-[var(--shell-sidebar-width-compact)] max-compact:p-[var(--shell-sidebar-padding-compact)]">
          <SidebarNav items={items} />
        </aside>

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
