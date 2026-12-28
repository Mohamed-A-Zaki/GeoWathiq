import {
  Bar,
  BarChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts'
import { useTranslation } from 'react-i18next'
import { formatNumber } from '@/shared/i18n/formatters'
import type { CountTableRow } from './count-table'
import type { DashboardStatusCount } from '../types'

export function StatusDonutChart({
  rows,
}: {
  rows: readonly DashboardStatusCount[]
}) {
  const { t, i18n } = useTranslation('dashboard')
  const total = rows.reduce((sum, row) => sum + row.count, 0)
  const slices = rows
    .map((row, index) => ({
      ...row,
      fill: 'var(--color-chart-' + (index + 4) + ')',
    }))
    .filter((row) => row.count > 0)
  return (
    <div aria-hidden="true" className="relative mx-auto mt-4 size-[180px]">
      <div className="absolute inset-0 rounded-full border-[22px] border-[var(--color-neutral-200)]" />
      <PieChart
        margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
        width={180}
        height={180}
        accessibilityLayer={false}
      >
        <Pie
          data={slices}
          dataKey="count"
          nameKey="status"
          cx={90}
          cy={90}
          innerRadius={68}
          outerRadius={90}
          startAngle={90}
          endAngle={-270}
          stroke="none"
          isAnimationActive={false}
        />
      </PieChart>
      <div className="absolute inset-0 grid content-center text-center">
        <strong className="text-[22px] tabular-nums">
          {formatNumber(total, undefined, i18n.language)}
        </strong>
        <span className="text-xs text-[var(--color-text-muted)]">
          {t('kpi.total')}
        </span>
      </div>
    </div>
  )
}
export function CategoryBarChart({ rows }: { rows: readonly CountTableRow[] }) {
  const { i18n } = useTranslation()
  const max = Math.max(1, ...rows.map((row) => row.count))
  return (
    <div aria-hidden="true" className="max-h-[280px] overflow-y-auto px-4 py-2">
      {rows.map((row) => (
        <div key={row.key} className="py-2">
          <div className="mb-1.5 flex justify-between gap-2 text-[13px]">
            <span className="min-w-0 [overflow-wrap:anywhere]">
              {row.label}
            </span>
            <strong className="tabular-nums">
              {formatNumber(row.count, undefined, i18n.language)}
            </strong>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-[var(--color-neutral-100)] rtl:-scale-x-100">
            {row.count > 0 && (
              <ResponsiveContainer width="100%" height={6} minWidth={0}>
                <BarChart
                  layout="vertical"
                  data={[row]}
                  margin={{ top: 0, left: 0, right: 0, bottom: 0 }}
                  accessibilityLayer={false}
                >
                  <XAxis
                    type="number"
                    hide
                    domain={[0, max]}
                    allowDataOverflow
                  />
                  <YAxis hide type="category" dataKey="label" />
                  <Bar
                    dataKey="count"
                    fill="var(--color-chart-1)"
                    barSize={6}
                    radius={3}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
