import { Eye } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { roleLabelKey } from '@/shared/lib/roles'
import { Badge } from '@/shared/ui/badge'

interface DashboardHeaderProps {
  name: string
  role: string | undefined
}

/**
 * Shared welcome header (DS-033, DS-040): signed-in name, subtitle with the
 * localized role badge, and the product scope chip. Both roles see the same
 * dashboard home (PRD-008, PRD-037).
 */
export function DashboardHeader({ name, role }: DashboardHeaderProps) {
  const { t } = useTranslation('dashboard')
  const { t: commonT } = useTranslation('common')

  return (
    <header className="mb-4 flex flex-wrap items-center justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[22px] leading-[1.35] font-bold">
          {t('welcome', { name })}
        </h1>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-1 text-[13px] text-[var(--color-text-muted)]">
          <span>{t('welcomeSub')}</span>
          <span aria-hidden="true">·</span>
          <Badge
            variant="secondary"
            className="border-[var(--color-secondary-200)] px-2 py-0.5 text-[11.5px] leading-[1.2] font-semibold"
          >
            {commonT(roleLabelKey(role))}
          </Badge>
        </p>
      </div>
      <span
        data-testid="dashboard-scope-chip"
        className="inline-flex shrink-0 items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--color-neutral-200)] bg-[var(--color-neutral-100)] px-[7px] py-px text-[11.5px] text-[var(--color-text-secondary)]"
      >
        <Eye aria-hidden="true" className="size-4" />
        {t('homeScope')}
      </span>
    </header>
  )
}
