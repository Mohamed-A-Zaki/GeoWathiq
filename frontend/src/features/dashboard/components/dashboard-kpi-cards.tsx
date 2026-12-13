import { useTranslation } from 'react-i18next'
import { formatNumber } from '@/shared/i18n/formatters'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card'
import { statusLabelKey } from '../status'
import type { DashboardSummary } from '../types'

interface DashboardKpiCardsProps {
  summary: DashboardSummary
}

/**
 * The total and one card per status as KPI tiles (PRD-029, PRD-030). The value
 * and its label are one readable unit, and every status is present even at 0.
 */
export function DashboardKpiCards({ summary }: DashboardKpiCardsProps) {
  const { t, i18n } = useTranslation('dashboard')
  const { t: commonT } = useTranslation('common')

  const valueClass =
    'text-[length:var(--dashboard-kpi-value-font)] font-semibold tabular-nums'

  return (
    <div
      data-testid="kpi-cards"
      className="grid items-start gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      <Card
        data-testid="kpi-total"
        className="gap-1 py-[var(--dashboard-kpi-padding)]"
      >
        <CardHeader className="px-[var(--dashboard-kpi-padding)]">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            {t('total')}
          </CardTitle>
        </CardHeader>
        <CardContent className="px-[var(--dashboard-kpi-padding)]">
          <p className={valueClass}>
            <span dir="ltr">
              {formatNumber(summary.total, undefined, i18n.language)}
            </span>
          </p>
        </CardContent>
      </Card>

      {summary.byStatus.map(({ status, count }) => (
        <Card
          key={status}
          data-testid={`kpi-${status}`}
          className="gap-1 py-[var(--dashboard-kpi-padding)]"
        >
          <CardHeader className="px-[var(--dashboard-kpi-padding)]">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {commonT(statusLabelKey(status))}
            </CardTitle>
          </CardHeader>
          <CardContent className="px-[var(--dashboard-kpi-padding)]">
            <p className={valueClass}>
              <span dir="ltr">
                {formatNumber(count, undefined, i18n.language)}
              </span>
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
