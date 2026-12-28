import { useState } from 'react'
import { Menu, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { NavLink } from 'react-router'
import { cn } from '@/shared/lib/cn'
import { useUiPreferencesStore } from '@/shared/stores/ui-preferences.store'
import { Button } from '@/shared/ui/button'
import { RowActionTooltip } from '@/shared/ui/tooltip'
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetTitle,
  SheetClose,
} from '@/shared/ui/sheet'
import type { NavigationItem } from './navigation'

interface SidebarNavProps {
  items: NavigationItem[]
  collapsed?: boolean
  toggleButton?: React.ReactNode
  onSelect?: () => void
}

/** Role-filtered links in the desktop sidebar and compact drawer. */
function SidebarNav({
  items,
  collapsed,
  onSelect,
  toggleButton,
}: SidebarNavProps) {
  const { t } = useTranslation('shell')

  return (
    <nav
      aria-label={t('nav.label')}
      className="flex flex-col gap-[var(--shell-sidebar-gap)]"
    >
      <div
        className={cn(
          'flex items-center',
          collapsed ? 'justify-center' : 'justify-between',
        )}
      >
        {!collapsed && (
          <div className="p-[var(--shell-nav-label-padding)] text-[length:var(--shell-nav-label-size)] text-[var(--shell-nav-label-fg)] tracking-[var(--shell-nav-label-tracking)]">
            {t('nav.label')}
          </div>
        )}
        {toggleButton}
      </div>
      {items.map(({ key, to, icon: Icon, labelKey, labelNamespace }) => {
        const label = labelKey
          ? t(labelKey, { ns: labelNamespace })
          : t(`nav.${key}`)

        const link = (
          <NavLink
            key={key}
            to={to}
            end={to === '/'}
            aria-label={label}
            onClick={onSelect}
            className={cn(
              'touch-hit-area relative flex items-center gap-[var(--shell-nav-item-gap)] rounded-[var(--shell-nav-item-radius)] border p-[var(--shell-nav-item-padding)] text-[length:var(--shell-nav-item-size)] transition-colors duration-fast ease-out',
              collapsed && 'justify-center p-[10px]',
              'border-transparent font-medium text-[var(--shell-nav-item-fg)] hover:bg-[var(--shell-nav-item-hover-bg)] hover:text-[var(--shell-nav-item-hover-fg)]',
              'aria-[current=page]:border-[var(--shell-nav-item-active-border)] aria-[current=page]:bg-[var(--shell-nav-item-active-bg)] aria-[current=page]:font-semibold aria-[current=page]:text-[var(--shell-nav-item-active-fg)]',
            )}
          >
            <Icon
              className="size-[var(--icon-size-md)] shrink-0"
              strokeWidth={1.8}
              aria-hidden="true"
            />
            {!collapsed && <span>{label}</span>}
          </NavLink>
        )
        return collapsed ? (
          <RowActionTooltip key={key} label={label}>
            {link}
          </RowActionTooltip>
        ) : (
          link
        )
      })}
    </nav>
  )
}

export function AppShellNavigation({ items }: SidebarNavProps) {
  const { t } = useTranslation('shell')
  const collapsed = useUiPreferencesStore((s) => s.sidebarCollapsed)
  const toggle = useUiPreferencesStore((s) => s.toggleDesktop)
  const Icon = collapsed ? PanelLeftOpen : PanelLeftClose
  const label = t(collapsed ? 'menu.expand' : 'menu.collapse')
  return (
    <aside
      className={cn(
        'flex shrink-0 flex-col gap-[var(--shell-sidebar-gap)] overflow-y-auto overscroll-contain border-e border-[var(--shell-sidebar-border)] bg-[var(--shell-sidebar-bg)]',
        collapsed
          ? 'w-[var(--shell-sidebar-width-compact)] p-[var(--shell-sidebar-padding-compact)]'
          : 'w-[var(--shell-sidebar-width)] p-[var(--shell-sidebar-padding)]',
      )}
    >
      <SidebarNav
        items={items}
        collapsed={collapsed}
        toggleButton={
          <RowActionTooltip label={label}>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={label}
              aria-expanded={!collapsed}
              onClick={() => toggle('sidebarCollapsed')}
            >
              <Icon aria-hidden className="rtl:rotate-180" />
            </Button>
          </RowActionTooltip>
        }
      />
    </aside>
  )
}

export function CompactNavigation({ items }: SidebarNavProps) {
  const { t, i18n } = useTranslation('shell')
  const [open, setOpen] = useState(false)
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={t('menu.open')}>
          <Menu aria-hidden />
        </Button>
      </SheetTrigger>
      <SheetContent
        side={i18n.dir() === 'rtl' ? 'right' : 'left'}
        showCloseButton={false}
        aria-describedby={undefined}
        className="overflow-y-auto p-[var(--shell-sidebar-padding)]"
      >
        <div className="flex items-center justify-between">
          <SheetTitle>{t('menu.title')}</SheetTitle>
          <SheetClose asChild>
            <Button variant="ghost" size="icon-sm" aria-label={t('menu.close')}>
              <X aria-hidden />
            </Button>
          </SheetClose>
        </div>
        <SidebarNav items={items} onSelect={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  )
}
