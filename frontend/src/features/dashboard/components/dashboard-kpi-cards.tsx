import {
  Box,
  CircleCheck,
  CircleX,
  Wrench,
  type LucideIcon,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { formatNumber } from '@/shared/i18n/formatters'
import { orderedStatusCounts, statusLabelKey } from '../status'
import type { DashboardAssetStatus, DashboardSummary } from '../types'

interface StatusKpiMeta {
  accentClass: string
  iconClass: string
  icon: LucideIcon
  noteKey?: string
}

const STATUS_KPI_META: Record<DashboardAssetStatus, StatusKpiMeta> = {
  good: {
    accentClass: 'border-t-[var(--color-success-700)]',
    iconClass: 'text-[var(--color-success-700)]',
    icon: CircleCheck,
    noteKey: 'kpi.goodNote',
  },
  needs_maintenance: {
    accentClass: 'border-t-[var(--color-warning-500)]',
    iconClass: 'text-[var(--color-warning-500)]',
    icon: Wrench,
  },
  out_of_service: {
    accentClass: 'border-t-[var(--color-danger-500)]',
    iconClass: 'text-[var(--color-danger-500)]',
    icon: CircleX,
  },
}

const KPI_TILE_CLASS =
  'min-w-0 rounded-[var(--radius-lg)] border border-[var(--color-border-default)] border-t-[3px] bg-[var(--color-surface-default)] px-4 py-[14px]'
const KPI_LABEL_CLASS =
  'flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]'
const KPI_VALUE_CLASS =
  'mt-1 text-[28px] leading-[1.25] font-bold [overflow-wrap:anywhere] tabular-nums'
const KPI_NOTE_CLASS =
  'mt-0.5 min-h-[16px] text-[11px] text-[var(--color-text-muted)]'

interface DashboardKpiCardsProps {
  summary: DashboardSummary
}

/**
 * The four dashboard KPI tiles (PRD-029, PRD-030, DS-033, DS-040): Total
 * assets plus the three statuses in fixed order, including zeros. Each tile
 * carries its accent top border, a glyph where applicable, its value, and its
 * note; tiles share the same layout and wrap to two columns at <=980px.
 */
export function DashboardKpiCards({ summary }: DashboardKpiCardsProps) {
  const { t, i18n } = useTranslation('dashboard')
  const { t: commonT } = useTranslation('common')
  const statuses = orderedStatusCounts(summary.byStatus)

  return (
    <div
      data-testid="kpi-cards"
      className="mb-4 grid grid-cols-4 items-stretch gap-3 max-[980px]:grid-cols-2"
    >
      <div
        data-testid="kpi-total"
        className={`${KPI_TILE_CLASS} border-t-[var(--color-primary-600)]`}
      >
        <div className={KPI_LABEL_CLASS}>
          <Box
            aria-hidden="true"
            className="size-4 text-[var(--color-primary-600)]"
          />
          <span className="min-w-0 [overflow-wrap:anywhere]">
            {t('kpi.total')}
          </span>
        </div>
        <p className={KPI_VALUE_CLASS}>
          {formatNumber(summary.total, undefined, i18n.language)}
        </p>
        <p className={KPI_NOTE_CLASS}>{t('kpi.totalNote')}</p>
      </div>

      {statuses.map(({ status, count }) => {
        const meta = STATUS_KPI_META[status]
        const Icon = meta.icon
        const note = meta.noteKey ? t(meta.noteKey) : '\u00a0'

        return (
          <div
            key={status}
            data-testid={`kpi-${status}`}
            className={`${KPI_TILE_CLASS} ${meta.accentClass}`}
          >
            <div className={KPI_LABEL_CLASS}>
              <Icon
                aria-hidden="true"
                className={`size-4 shrink-0 ${meta.iconClass}`}
              />
              <span className="min-w-0 [overflow-wrap:anywhere]">
                {commonT(statusLabelKey(status))}
              </span>
            </div>
            <p className={KPI_VALUE_CLASS}>
              {formatNumber(count, undefined, i18n.language)}
            </p>
            <p className={KPI_NOTE_CLASS}>{note}</p>
          </div>
        )
      })}
    </div>
  )
}
