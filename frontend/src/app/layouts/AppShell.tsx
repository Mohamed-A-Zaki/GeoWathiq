import { useState } from 'react'
import { LogOut, MapPin, Menu } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, Outlet, useNavigate } from 'react-router'
import { useLogout } from '@/features/auth'
import { getCurrentLanguage } from '@/shared/i18n'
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
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/shared/ui/sheet'
import { LanguageSwitch } from '@/shared/components/language-switch'
import {
  roleLabelKey,
  visibleNavigation,
  type NavigationItem,
} from './navigation'

interface SidebarNavProps {
  items: NavigationItem[]
  onNavigate?: () => void
}

/** Role-filtered links shared by the persistent sidebar and the mobile sheet. */
function SidebarNav({ items, onNavigate }: SidebarNavProps) {
  const { t } = useTranslation('common')

  return (
    <nav aria-label={t('shell.nav.label')} className="flex flex-col gap-1 p-3">
      {items.map(({ key, to, icon: Icon }) => (
        <NavLink
          key={key}
          to={to}
          end
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'flex min-h-[var(--layout-touch-target-min)] items-center gap-3 rounded-[var(--radius-sm)] px-3 text-sm font-medium transition-colors duration-fast lg:min-h-0 lg:py-2',
              isActive
                ? 'bg-[var(--color-surface-muted)] text-[var(--color-action-primary)]'
                : 'text-[var(--color-text-secondary)] hover:bg-accent hover:text-accent-foreground',
            )
          }
        >
          <Icon className="size-4" aria-hidden="true" />
          <span>{t(`shell.nav.${key}`)}</span>
        </NavLink>
      ))}
    </nav>
  )
}

/** Account dropdown with the signed-in name, role, and sign-out (How step 1, 4). */
function AccountMenu() {
  const { t } = useTranslation('common')
  const navigate = useNavigate()
  const user = useSessionStore((state) => state.user)
  const logout = useLogout()

  function handleSignOut() {
    logout.mutate(undefined, {
      onSuccess: () => navigate('/login', { replace: true }),
    })
  }

  return (
    <DropdownMenu dir={getCurrentLanguage() === 'ar' ? 'rtl' : 'ltr'}>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label={t('shell.account.label')}
        >
          <span className="max-w-40 truncate">{user?.name}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-48">
        <DropdownMenuLabel className="flex flex-col gap-0.5">
          <span className="truncate">{user?.name}</span>
          <span className="text-xs font-normal text-muted-foreground">
            {t(roleLabelKey(user?.role))}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          disabled={logout.isPending}
          onSelect={handleSignOut}
        >
          <LogOut aria-hidden="true" />
          <span>{t('shell.account.signOut')}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/**
 * Authenticated responsive shell: compact header, role-filtered sidebar, and a
 * mobile drawer (How steps 1-5, PRD-004, PRD-005, PRD-008).
 */
export function AppShell() {
  const { t } = useTranslation('common')
  const role = useSessionStore((state) => state.user?.role)
  const [mobileOpen, setMobileOpen] = useState(false)

  const items = visibleNavigation(role)
  const isRtl = getCurrentLanguage() === 'ar'

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-[var(--z-toast)] focus:rounded-[var(--radius-sm)] focus:bg-[var(--color-surface-default)] focus:px-3 focus:py-2 focus:text-sm focus:font-medium"
      >
        {t('shell.skipToContent')}
      </a>

      <header className="z-[var(--z-sticky)] flex h-[var(--layout-header-height)] shrink-0 items-center gap-2 border-b bg-[var(--color-surface-default)] px-3 sm:px-4">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="lg:hidden"
          aria-label={t('shell.menu.open')}
          onClick={() => setMobileOpen(true)}
        >
          <Menu aria-hidden="true" />
        </Button>
        <Link
          to="/"
          className="flex items-center gap-2 text-[var(--color-text-primary)] no-underline"
        >
          <MapPin
            className="size-5 text-[var(--color-action-primary)]"
            aria-hidden="true"
          />
          <span className="font-semibold">{t('app.title')}</span>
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
          <div className="mx-auto w-full max-w-[var(--layout-content-max)]">
            <Outlet />
          </div>
        </main>
      </div>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side={isRtl ? 'right' : 'left'}
          className="w-[var(--layout-sidebar-width)] p-0 sm:max-w-[var(--layout-sidebar-width)]"
        >
          <SheetHeader className="border-b">
            <SheetTitle>{t('shell.menu.title')}</SheetTitle>
            <SheetDescription className="sr-only">
              {t('shell.nav.label')}
            </SheetDescription>
          </SheetHeader>
          <SidebarNav items={items} onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>
    </div>
  )
}
