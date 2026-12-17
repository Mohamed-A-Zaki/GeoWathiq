import { useState, type ComponentProps, type ReactNode } from 'react'
import { LogOut, MapPin, Menu, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, Outlet, useNavigate } from 'react-router'
import { useSignOut } from '@/features/auth'
import { BidiText } from '@/shared/components/layout/BidiText'
import { LanguageSwitch } from '@/shared/components/layout/LanguageSwitch'
import { PageHeader } from '@/shared/components/page-header'
import { useDirection } from '@/shared/hooks/useDirection'
import { cn } from '@/shared/lib/cn'
import { useSessionStore } from '@/shared/stores/session.store'
import { Button } from '@/shared/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/shared/ui/sheet'
import {
  roleLabelKey,
  visibleNavigation,
  type NavigationItem,
} from './navigation'

interface SidebarNavProps {
  items: NavigationItem[]
  onNavigate?: () => void
  touchTargets?: boolean
}

/** Role-filtered links shared by the persistent sidebar and the mobile sheet. */
function SidebarNav({
  items,
  onNavigate,
  touchTargets = false,
}: SidebarNavProps) {
  const { t } = useTranslation('shell')

  return (
    <nav aria-label={t('nav.label')} className="flex flex-col gap-1 p-3">
      {items.map(({ key, to, icon: Icon }) => (
        <NavLink
          key={key}
          to={to}
          end={to === '/'}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-3 rounded-[var(--radius-sm)] ps-3 pe-3 py-2 text-sm font-medium transition-colors duration-fast',
              touchTargets
                ? 'min-h-[var(--layout-touch-target-min)]'
                : 'min-h-[var(--layout-touch-target-min)] lg:min-h-0',
              isActive
                ? 'bg-[var(--color-surface-muted)] text-[var(--color-action-primary)]'
                : 'text-[var(--color-text-secondary)] hover:bg-accent hover:text-accent-foreground',
            )
          }
        >
          <Icon className="size-5" aria-hidden="true" />
          <span>{t(`nav.${key}`)}</span>
        </NavLink>
      ))}
    </nav>
  )
}

/** Account dropdown with the signed-in name, role, and sign-out (How step 1, 4). */
function AccountMenu() {
  const { t } = useTranslation('shell')
  const { t: tCommon } = useTranslation('common')
  const direction = useDirection()
  const navigate = useNavigate()
  const user = useSessionStore((state) => state.user)
  const signOut = useSignOut()

  function handleSignOut() {
    signOut.mutate(undefined, {
      onSuccess: () => navigate('/login', { replace: true }),
    })
  }

  return (
    <DropdownMenu dir={direction}>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label={t('account.label')}
        >
          <BidiText className="inline-block max-w-40 truncate">
            {user?.name}
          </BidiText>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-48">
        <DropdownMenuLabel className="flex flex-col gap-0.5">
          <BidiText className="max-w-56 truncate">{user?.name}</BidiText>
          {user?.username ? (
            <BidiText className="max-w-56 truncate text-xs font-normal text-muted-foreground">
              {user.username}
            </BidiText>
          ) : null}
          <span className="text-xs font-normal text-muted-foreground">
            {tCommon(roleLabelKey(user?.role))}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          disabled={signOut.isPending}
          onSelect={handleSignOut}
        >
          <LogOut aria-hidden="true" className="rtl:rotate-180" />
          <span>{t('account.signOut')}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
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
 * Authenticated responsive shell: compact header, role-filtered fixed sidebar,
 * main-only scrolling, and a mobile drawer (How steps 1-5, PRD-004, PRD-005,
 * PRD-037, DS-025, DS-026, DS-030, DS-031, DS-039).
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
  const direction = useDirection()
  const [mobileOpen, setMobileOpen] = useState(false)
  const items = visibleNavigation(role)
  const content = children ?? <Outlet />

  return (
    <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
      <div className="flex h-dvh flex-col overflow-hidden">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-[var(--z-toast)] focus:rounded-[var(--radius-sm)] focus:bg-[var(--color-surface-default)] focus:px-3 focus:py-2 focus:text-sm focus:font-medium"
        >
          {t('skipToContent')}
        </a>

        <header className="z-[var(--z-sticky)] flex h-[var(--layout-header-height)] shrink-0 items-center gap-2 border-b bg-[var(--color-surface-default)] ps-3 pe-3 sm:ps-4 sm:pe-4">
          <SheetTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="min-h-[var(--layout-touch-target-min)] min-w-[var(--layout-touch-target-min)] lg:hidden"
              aria-label={t('menu.open')}
            >
              <Menu aria-hidden="true" className="size-6" />
            </Button>
          </SheetTrigger>
          <Link
            to="/"
            className="flex items-center gap-2 text-[var(--color-text-primary)] no-underline"
          >
            <MapPin
              className="size-5 text-[var(--color-action-primary)]"
              aria-hidden="true"
            />
            <span className="font-semibold">{tCommon('app.title')}</span>
          </Link>
          <div className="ms-auto flex items-center gap-1 sm:gap-2">
            <LanguageSwitch />
            <AccountMenu />
          </div>
        </header>

        <div className="flex min-h-0 flex-1">
          <aside className="hidden w-[var(--layout-sidebar-width)] shrink-0 border-e bg-[var(--color-surface-default)] lg:block">
            <SidebarNav items={items} />
          </aside>
          <main
            id="main-content"
            className="custom-scrollbar relative min-w-0 flex-1 overflow-y-auto p-4 sm:p-6"
            tabIndex={0}
          >
            <div className="mx-auto flex w-full max-w-[var(--layout-content-max)] flex-col gap-6">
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

      <SheetContent
        side={direction === 'rtl' ? 'right' : 'left'}
        showCloseButton={false}
        className="w-[var(--layout-sidebar-width)] max-w-[85vw] p-0 sm:max-w-[var(--layout-sidebar-width)]"
      >
        <SheetHeader className="flex-row items-center justify-between gap-2 border-b p-2 ps-4">
          <SheetTitle>{t('menu.title')}</SheetTitle>
          <SheetDescription className="sr-only">
            {t('nav.label')}
          </SheetDescription>
          <SheetClose asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="min-h-[var(--layout-touch-target-min)] min-w-[var(--layout-touch-target-min)]"
              aria-label={t('menu.close')}
            >
              <X aria-hidden="true" />
            </Button>
          </SheetClose>
        </SheetHeader>
        <SidebarNav
          items={items}
          touchTargets
          onNavigate={() => setMobileOpen(false)}
        />
      </SheetContent>
    </Sheet>
  )
}
