import { useState } from 'react'
import { ArrowRight, Boxes, Map as MapIcon, Tags, Users } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { roleLabelKey } from '@/shared/lib/roles'
import { useSessionStore } from '@/shared/stores/session.store'
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardHeader } from '@/shared/ui/card'
import { Skeleton } from '@/shared/ui/skeleton'
import { useDashboardSummary } from '../api/useDashboardSummary'
import {
  CountBarChart,
  type CountBarDatum,
} from '../components/count-bar-chart'
import { CountTable } from '../components/count-table'
import { DashboardKpiCards } from '../components/dashboard-kpi-cards'
import { statusLabelKey } from '../status'
import type {
  DashboardAssetStatus,
  DashboardCategoryCount,
  DashboardSummary,
} from '../types'

const STATUS_CHART_COLORS: Record<DashboardAssetStatus, string> = {
  good: 'var(--color-chart-4)',
  needs_maintenance: 'var(--color-chart-5)',
  out_of_service: 'var(--color-chart-6)',
}

const CATEGORY_CHART_COLORS = [
  'var(--color-chart-1)',
  'var(--color-chart-2)',
  'var(--color-chart-3)',
] as const

// Quick-access destinations on the admin dashboard home (PRD-037, DS-032).
// The dashboard itself is never a card.
const QUICK_ACCESS_ITEMS = [
  { key: 'assets', to: '/assets', icon: Boxes },
  { key: 'map', to: '/map', icon: MapIcon },
  { key: 'users', to: '/users', icon: Users },
  { key: 'categories', to: '/categories', icon: Tags },
] as const

function statusChartData(
  summary: DashboardSummary,
  label: (status: DashboardAssetStatus) => string,
): CountBarDatum[] {
  return summary.byStatus.map(({ status, count }) => ({
    key: status,
    label: label(status),
    value: count,
    color: STATUS_CHART_COLORS[status],
  }))
}

/**
 * Ranks categories for the chart: count descending, then name ascending. Only
 * the top N are charted; any remaining counts are aggregated into one "Other"
 * bar (DS-028). The exact table keeps using the API's full name order.
 */
// eslint-disable-next-line react-refresh/only-export-components -- TASK-085 exports the pure chart builder beside its only component.
export function buildCategoryChartData(
  categories: readonly DashboardCategoryCount[],
  otherLabel: string,
  topN = 8,
): CountBarDatum[] {
  const ranked = [...categories].sort(
    (left, right) =>
      right.count - left.count || left.name.localeCompare(right.name),
  )
  const top = ranked.slice(0, topN).map((category, index) => ({
    key: category.id,
    label: category.name,
    value: category.count,
    color: CATEGORY_CHART_COLORS[index % CATEGORY_CHART_COLORS.length],
  }))
  const remaining = ranked.slice(topN)

  if (remaining.length === 0) {
    return top
  }

  return [
    ...top,
    {
      key: 'other',
      label: otherLabel,
      value: remaining.reduce((sum, category) => sum + category.count, 0),
      color: 'var(--color-chart-3)',
    },
  ]
}

/**
 * The System Admin dashboard home: welcome/role header, quick-access cards, then
 * total, by-status, and by-category indicators as KPI cards, bar charts, and
 * exact-count tables (PRD-029, PRD-030, PRD-031, PRD-037, DS-016, DS-022,
 * DS-032).
 */
export function DashboardPage() {
  const { t } = useTranslation('dashboard')
  const { t: commonT } = useTranslation('common')
  const user = useSessionStore((state) => state.user)
  const summaryQuery = useDashboardSummary()
  const summary = summaryQuery.data
  const [showCategoryTable, setShowCategoryTable] = useState(true)

  const statusChart = summary
    ? statusChartData(summary, (status) => commonT(statusLabelKey(status)))
    : []
  const categoryChart = summary
    ? buildCategoryChartData(summary.byCategory, t('byCategory.other'))
    : []
  const statusRows = statusChart.map(({ key, label, value }) => ({
    key,
    label,
    count: value,
  }))
  const categoryRows = (summary?.byCategory ?? []).map((category) => ({
    key: category.id,
    label: category.name,
    count: category.count,
  }))

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t('title')}</h1>
        <p className="text-muted-foreground">{t('subtitle')}</p>
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-muted-foreground">
            {t('welcome', { name: user?.name ?? '' })}
          </p>
          <Badge variant="secondary">{commonT(roleLabelKey(user?.role))}</Badge>
        </div>
      </header>

      <section
        className="flex flex-col gap-3"
        aria-labelledby="dashboard-quick-links-title"
      >
        <h2 id="dashboard-quick-links-title" className="text-lg font-medium">
          {t('quickLinksTitle')}
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {QUICK_ACCESS_ITEMS.map(({ key, to, icon: Icon }) => (
            <Link
              key={key}
              to={to}
              className="group flex min-h-[var(--layout-touch-target-min)] items-center gap-3 rounded-[var(--radius-md)] border bg-[var(--card-bg)] px-4 py-3 text-[var(--color-text-primary)] no-underline transition-colors duration-fast hover:border-[var(--color-border-strong)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-text-primary)]"
            >
              <span className="flex size-9 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-surface-muted)] text-[var(--color-action-primary)]">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span className="font-medium">{commonT(`shell.nav.${key}`)}</span>
              <ArrowRight
                className="ms-auto size-4 text-muted-foreground rtl:-scale-x-100"
                aria-hidden="true"
              />
            </Link>
          ))}
        </div>
      </section>

      {summaryQuery.isError ? (
        <Alert variant="error">
          <AlertTitle>{t('errorTitle')}</AlertTitle>
          <AlertDescription>
            <span>{t('errorMessage')}</span>
            <Button
              type="button"
              variant="link"
              className="h-auto p-0"
              onClick={() => void summaryQuery.refetch()}
            >
              {t('retry')}
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      {summaryQuery.isLoading ? <DashboardSkeleton /> : null}

      {!summaryQuery.isLoading && !summaryQuery.isError && summary ? (
        <>
          {summary.total === 0 ? (
            <p role="status" className="text-sm text-muted-foreground">
              {t('empty')}
            </p>
          ) : null}

          <DashboardKpiCards summary={summary} />

          <div className="grid gap-4 xl:grid-cols-2">
            <Card>
              <CardHeader>
                <h2 className="text-lg font-semibold">{t('byStatus.title')}</h2>
                <p className="text-sm text-muted-foreground">
                  {t('byStatus.description')}
                </p>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <CountBarChart data={statusChart} testId="status-chart" />
                <CountTable
                  testId="status-table"
                  caption={t('byStatus.tableCaption')}
                  labelHeader={t('byStatus.labelColumn')}
                  countHeader={t('byStatus.countColumn')}
                  rows={statusRows}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <h2 className="text-lg font-semibold">
                  {t('byCategory.title')}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {t('byCategory.description')}
                </p>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <CountBarChart data={categoryChart} testId="category-chart" />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="self-start"
                  aria-expanded={showCategoryTable}
                  aria-controls="category-count-table"
                  onClick={() => setShowCategoryTable((visible) => !visible)}
                >
                  {showCategoryTable
                    ? t('byCategory.hideTable')
                    : t('byCategory.showTable')}
                </Button>
                <div
                  id="category-count-table"
                  hidden={!showCategoryTable}
                  className="max-h-[var(--dashboard-breakdown-height)] overflow-y-auto"
                >
                  <CountTable
                    testId="category-table"
                    caption={t('byCategory.tableCaption')}
                    labelHeader={t('byCategory.labelColumn')}
                    countHeader={t('byCategory.countColumn')}
                    rows={categoryRows}
                  />
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      ) : null}
    </div>
  )
}

function DashboardSkeleton() {
  const { t } = useTranslation('dashboard')

  return (
    <div className="flex flex-col gap-6">
      <span role="status" className="sr-only">
        {t('loading')}
      </span>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-28" />
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <Skeleton className="h-72" />
        <Skeleton className="h-72" />
      </div>
    </div>
  )
}
