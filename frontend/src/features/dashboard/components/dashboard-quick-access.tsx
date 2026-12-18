import {
  Box,
  Layers,
  Map as MapIcon,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

type QuickAccessKey = 'assets' | 'map' | 'categories' | 'accounts'

interface QuickAccessItem {
  key: QuickAccessKey
  to: string
  icon: LucideIcon
  adminOnly: boolean
}

/** Quick-access destinations in the prototype order (PRD-037, DS-040). */
const QUICK_ACCESS_ITEMS: readonly QuickAccessItem[] = [
  { key: 'assets', to: '/assets', icon: Box, adminOnly: false },
  { key: 'map', to: '/map', icon: MapIcon, adminOnly: false },
  { key: 'categories', to: '/categories', icon: Layers, adminOnly: true },
  { key: 'accounts', to: '/accounts', icon: Users, adminOnly: true },
]

interface DashboardQuickAccessProps {
  isAdmin: boolean
}

/**
 * Role-appropriate quick-access links (PRD-037, TASK-027 How 3): Assets and
 * Map for both roles, Categories and Accounts only for System Admin. Cards are
 * real links so they are keyboard and assistive-technology accessible.
 */
export function DashboardQuickAccess({ isAdmin }: DashboardQuickAccessProps) {
  const { t } = useTranslation('dashboard')
  const items = QUICK_ACCESS_ITEMS.filter((item) => !item.adminOnly || isAdmin)

  return (
    <section
      aria-labelledby="dashboard-quick-title"
      className="mb-4"
      data-testid="quick-access"
    >
      <h2 id="dashboard-quick-title" className="sr-only">
        {t('quickLinksTitle')}
      </h2>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-[10px] max-[980px]:grid-cols-1">
        {items.map(({ key, to, icon: Icon }) => (
          <Link
            key={key}
            to={to}
            aria-label={t(`quick.${key}.title`)}
            data-testid={`quick-${key}`}
            className="flex min-h-[44px] min-w-0 items-center gap-[10px] rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-default)] px-3 py-[11px] text-start text-[var(--color-text-primary)] no-underline transition-colors hover:border-[var(--color-primary-600)] hover:bg-[var(--color-primary-50)] hover:text-[var(--color-text-primary)]"
          >
            <span className="flex size-[34px] shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary-50)] text-[var(--color-primary-700)]">
              <Icon aria-hidden="true" className="size-5" />
            </span>
            <span className="min-w-0">
              <span className="block text-[13px] font-semibold">
                {t(`quick.${key}.title`)}
              </span>
              <span className="block text-[11.5px] text-[var(--color-text-muted)]">
                {t(`quick.${key}.description`)}
              </span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  )
}
