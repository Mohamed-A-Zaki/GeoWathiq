import { useTranslation } from 'react-i18next'
import { formatNumber } from '@/shared/i18n/formatters'
import { StatusBadge } from '@/shared/components/StatusBadge'
import { Card } from '@/shared/ui/card'
import { orderedStatusCounts, statusLabelKey } from '../status'
import type { DashboardStatusCount } from '../types'
import { CountTable } from './count-table'

interface StatusBreakdownProps {
  byStatus: readonly DashboardStatusCount[]
}

/**
 * Status breakdown card (PRD-014, PRD-029, PRD-030, DS-033, DS-040): all
 * three statuses in fixed order including zeros, each shown with the shared
 * StatusBadge (color, glyph, and localized label) and its exact count. A
 * visually hidden table carries the same complete summary for assistive
 * technology.
 */
export function StatusBreakdown({ byStatus }: StatusBreakdownProps) {
  const { t, i18n } = useTranslation('dashboard')
  const { t: commonT } = useTranslation('common')
  const statuses = orderedStatusCounts(byStatus)
  const tableRows = statuses.map(({ status, count }) => ({
    key: status,
    label: commonT(statusLabelKey(status)),
    count,
  }))

  return (
    <Card
      role="region"
      aria-labelledby="dashboard-status-title"
      data-testid="status-card"
      className="gap-0 overflow-hidden rounded-[var(--radius-lg)] py-0"
    >
      <div className="border-b border-[var(--color-border-default)] px-4 py-[14px]">
        <h2 id="dashboard-status-title" className="text-sm font-semibold">
          {t('byStatus.title')}
        </h2>
        <p className="text-xs text-[var(--color-text-muted)]">
          {t('byStatus.meta')}
        </p>
      </div>

      <ul data-testid="status-list">
        {statuses.map(({ status, count }) => (
          <li
            key={status}
            data-testid={`status-row-${status}`}
            className="flex items-center justify-between gap-[10px] border-b border-[var(--color-neutral-200)] px-4 py-[11px] last:border-b-0"
          >
            <StatusBadge
              status={status}
              label={commonT(statusLabelKey(status))}
            />
            <span className="text-[13px] font-bold tabular-nums">
              {formatNumber(count, undefined, i18n.language)}
            </span>
          </li>
        ))}
      </ul>

      <div className="sr-only">
        <CountTable
          testId="status-table"
          caption={t('byStatus.tableCaption')}
          labelHeader={t('byStatus.labelColumn')}
          countHeader={t('byStatus.countColumn')}
          rows={tableRows}
        />
      </div>
    </Card>
  )
}
