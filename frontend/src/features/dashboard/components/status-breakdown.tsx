import { lazy, Suspense } from 'react'
import { useTranslation } from 'react-i18next'
import { Card } from '@/shared/ui/card'
import { orderedStatusCounts, statusLabelKey } from '../status'
import type { DashboardStatusCount } from '../types'
import { CountTable } from './count-table'

const StatusDonutChart = lazy(async () => ({
  default: (await import('./dashboard-charts')).StatusDonutChart,
}))

interface StatusBreakdownProps {
  byStatus: readonly DashboardStatusCount[]
}

export function StatusBreakdown({ byStatus }: StatusBreakdownProps) {
  const { t } = useTranslation('dashboard')
  const { t: commonT } = useTranslation('common')
  const statuses = orderedStatusCounts(byStatus)
  const tableRows = statuses.map(({ status, count }) => ({
    key: status,
    status,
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

      <Suspense fallback={<div style={{ height: 212 }} />}>
        <StatusDonutChart rows={statuses} />
      </Suspense>
      <div className="mt-4 min-w-0 border-t border-[var(--color-border-default)]">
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
