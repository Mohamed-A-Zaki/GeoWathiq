import { useSearchParams } from 'react-router'
import { DashboardFilterBar } from '../components/dashboard-filter-bar'
import type { DashboardFilters } from '../types'
import { useTranslation } from 'react-i18next'
import { isSystemAdmin } from '@/shared/lib/roles'
import { useSessionStore } from '@/shared/stores/session.store'
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert'
import { Button } from '@/shared/ui/button'
import { Skeleton } from '@/shared/ui/skeleton'
import { useDashboardSummary } from '../api/useDashboardSummary'
import { CategoryBreakdown } from '../components/category-breakdown'
import { DashboardHeader } from '../components/dashboard-header'
import { DashboardKpiCards } from '../components/dashboard-kpi-cards'
import { DashboardQuickAccess } from '../components/dashboard-quick-access'
import { StatusBreakdown } from '../components/status-breakdown'

/**
 * Shared dashboard home at `/` for both roles (PRD-008, PRD-037, DS-033,
 * DS-040): welcome header, four KPI
 * tiles, and zero-filled category and status breakdowns with loading, error,
 * and zero-asset states.
 */
export function DashboardPage() {
  const { t } = useTranslation('dashboard')
  const user = useSessionStore((state) => state.user)
  const [params, setParams] = useSearchParams()
  const keys = ['categoryId', 'status', 'from', 'to'] as const
  const filters: DashboardFilters = {}
  for (const key of keys) {
    const value = params.get(key)
    if (value) filters[key] = value
  }
  function commit(next: DashboardFilters) {
    const updated = new URLSearchParams(params)
    for (const key of keys) {
      const value = next[key]
      if (value) updated.set(key, value)
      else updated.delete(key)
    }
    setParams(updated)
  }
  const summaryQuery = useDashboardSummary(filters)
  const summary = summaryQuery.data
  const isAdmin = isSystemAdmin(user?.role)

  return (
    <div className="min-w-0">
      <DashboardHeader name={user?.name ?? ''} role={user?.role} />

      <DashboardFilterBar
        key={params.toString()}
        applied={filters}
        categories={summary?.byCategory ?? []}
        commit={commit}
      />
      <span className="sr-only" role="status">
        {summary
          ? t('filters.results', { count: summary.total })
          : summaryQuery.isLoading
            ? t('loading')
            : ''}
      </span>
      {summaryQuery.isError ? (
        <Alert variant="error" role="alert" data-testid="dashboard-error">
          <AlertTitle>{t('errorTitle')}</AlertTitle>
          <AlertDescription>
            <span>{t('errorMessage')}</span>{' '}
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
      {summaryQuery.isError && <DashboardQuickAccess isAdmin={isAdmin} />}

      {!summaryQuery.isLoading && !summaryQuery.isError && summary ? (
        <>
          {summary.total === 0 ? (
            <p
              role="status"
              data-testid="dashboard-empty"
              className="mb-4 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-muted)] px-4 py-3 text-[13px] text-[var(--color-text-secondary)]"
            >
              {Object.keys(filters).length ? t('filters.empty') : t('empty')}
            </p>
          ) : null}

          <DashboardKpiCards summary={summary} />
          <DashboardQuickAccess isAdmin={isAdmin} />

          <div
            data-testid="dash-grid"
            className="grid grid-cols-[1.25fr_1fr] gap-3.5 max-[981px]:grid-cols-1"
          >
            <CategoryBreakdown
              categories={summary.byCategory}
              isAdmin={isAdmin}
            />
            <StatusBreakdown byStatus={summary.byStatus} />
          </div>
        </>
      ) : null}
    </div>
  )
}

function DashboardSkeleton() {
  const { t } = useTranslation('dashboard')

  return (
    <div data-testid="dashboard-skeleton" className="flex flex-col gap-4">
      <span role="status" className="sr-only">
        {t('loading')}
      </span>
      <div className="grid grid-cols-4 gap-3 max-[981px]:grid-cols-2">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton
            key={index}
            className="h-[108px] rounded-[var(--radius-lg)]"
          />
        ))}
      </div>
      <div className="grid grid-cols-[1.25fr_1fr] gap-3.5 max-[981px]:grid-cols-1">
        <Skeleton className="h-[570px] rounded-[var(--radius-lg)]" />
        <Skeleton className="h-[500px] rounded-[var(--radius-lg)]" />
      </div>
    </div>
  )
}
