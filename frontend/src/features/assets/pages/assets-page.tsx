import { useEffect, useMemo, useState } from 'react'
import { Eye, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useCategories } from '@/features/categories'
import {
  AssetFilterBar,
  type AssetFilterCategoryOption,
} from '@/shared/components/filters'
import { ErrorState } from '@/shared/components/error-state'
import { PaginationControls } from '@/shared/components/list/PaginationControls'
import { LoadingState } from '@/shared/components/loading-state'
import {
  getAssetDateError,
  hasActiveAssetFilters,
  parseAssetColumnSort,
  parseAssetPage,
  parseAssetSortOrder,
  parseAssetStatus,
  serializeAssetListParams,
  defaultAssetSortOrder,
  type AssetFilterValues,
} from '@/shared/lib/asset-filter-params'
import { Alert } from '@/shared/ui/alert'
import { Button } from '@/shared/ui/button'
import { useSessionStore } from '@/shared/stores/session.store'
import { useAssets } from '../api/asset-queries'
import type {
  AssetRegistryItem,
  AssetRegistryListParams,
} from '../api/asset-queries'
import { AssetsEmptyState } from '../components/list/assets-empty-state'
import { AssetsTable } from '../components/list/assets-table'
import { DeleteAssetDialog } from '../components/list/delete-asset-dialog'

type AssetColumnField = 'asset_number' | 'name' | 'created_at'
type AssetColumnOrder = 'asc' | 'desc'

const EMPTY_CATEGORIES: readonly AssetFilterCategoryOption[] = []

function setOrDelete(
  params: URLSearchParams,
  key: string,
  value: string | null,
): void {
  if (value) {
    params.set(key, value)
  } else {
    params.delete(key)
  }
}

/**
 * Asset registry list (TASK-025, PRD-022, PRD-036, PRD-048, DS-040).
 * Search, category/status/date filters, sort column/direction, and page live
 * in the URL so reload and sharing reproduce the server-driven view. With an
 * effective search and no explicitly chosen column the request uses
 * `sort=relevance` (no `order`); choosing a column overrides relevance;
 * clearing filters/search restores the newest-first default.
 */
export function AssetsPage() {
  const { t } = useTranslation('assets')
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const canManage = useSessionStore(
    (state) => state.user?.role === 'system_admin',
  )
  const [deleteAsset, setDeleteAsset] = useState<AssetRegistryItem | null>(null)

  const categoriesQuery = useCategories()
  const categories = categoriesQuery.data ?? EMPTY_CATEGORIES

  const search = searchParams.get('search') ?? ''
  const categoryId = searchParams.get('categoryId') ?? ''
  const status = parseAssetStatus(searchParams.get('status'))
  const from = searchParams.get('from') ?? ''
  const to = searchParams.get('to') ?? ''
  const explicitSort = parseAssetColumnSort(searchParams.get('sort'))
  const explicitOrder = explicitSort
    ? (parseAssetSortOrder(searchParams.get('order')) ??
      defaultAssetSortOrder(explicitSort))
    : null
  const page = parseAssetPage(searchParams.get('page'))

  const filterValues = useMemo<AssetFilterValues>(
    () => ({ search, categoryId, status, from, to }),
    [categoryId, from, search, status, to],
  )
  const dateError = getAssetDateError(filterValues)
  const listParams = useMemo<AssetRegistryListParams>(
    () =>
      serializeAssetListParams({
        ...filterValues,
        sort: explicitSort ?? undefined,
        order: explicitOrder ?? undefined,
        page,
      }),
    [explicitOrder, explicitSort, filterValues, page],
  )
  const assetsQuery = useAssets(listParams, { enabled: dateError === null })
  const data = assetsQuery.data
  const meta = data?.meta
  const items = data?.items ?? []
  const pageCount = Math.max(1, meta?.totalPages ?? 0)
  const hasFilters = hasActiveAssetFilters(filterValues)
  const fromRow =
    meta && items.length > 0 ? (meta.page - 1) * meta.pageSize + 1 : 0
  const toRow =
    meta && items.length > 0
      ? (meta.page - 1) * meta.pageSize + items.length
      : 0

  // Render the server-clamped page: a stale or hand-edited page beyond the
  // last page is replaced in the URL with `meta.page` (PRD-036).
  useEffect(() => {
    if (!meta || meta.page === page) {
      return
    }

    const next = new URLSearchParams(searchParams)
    if (meta.page <= 1) {
      next.delete('page')
    } else {
      next.set('page', String(meta.page))
    }
    setSearchParams(next, { replace: true })
  }, [meta, page, searchParams, setSearchParams])

  function dropNonColumnSort(next: URLSearchParams) {
    if (!parseAssetColumnSort(next.get('sort'))) {
      next.delete('sort')
      next.delete('order')
    }
  }

  function handleFiltersChange(values: AssetFilterValues) {
    const next = new URLSearchParams(searchParams)
    setOrDelete(next, 'search', values.search || null)
    setOrDelete(next, 'categoryId', values.categoryId || null)
    setOrDelete(next, 'status', values.status || null)
    setOrDelete(next, 'from', values.from || null)
    setOrDelete(next, 'to', values.to || null)
    // Clearing the search while no column was chosen drops relevance too.
    dropNonColumnSort(next)
    next.delete('page')
    setSearchParams(next, { replace: true })
  }

  function handleClearFilters() {
    const next = new URLSearchParams(searchParams)
    next.delete('search')
    next.delete('categoryId')
    next.delete('status')
    next.delete('from')
    next.delete('to')
    next.delete('sort')
    next.delete('order')
    next.delete('page')
    setSearchParams(next, { replace: true })
  }

  function handleSort(field: AssetColumnField) {
    const currentOrder: AssetColumnOrder | null =
      explicitSort === field
        ? (explicitOrder ?? defaultAssetSortOrder(field))
        : null
    const nextOrder: AssetColumnOrder = currentOrder
      ? currentOrder === 'asc'
        ? 'desc'
        : 'asc'
      : defaultAssetSortOrder(field)
    const next = new URLSearchParams(searchParams)
    next.set('sort', field)
    next.set('order', nextOrder)
    next.delete('page')
    setSearchParams(next, { replace: true })
  }

  function handlePageChange(nextPage: number) {
    const clamped = Math.min(Math.max(1, nextPage), pageCount)
    const next = new URLSearchParams(searchParams)
    setOrDelete(next, 'page', clamped === 1 ? null : String(clamped))
    setSearchParams(next)
  }

  function handleViewDetails(asset: AssetRegistryItem) {
    navigate(`/assets/${encodeURIComponent(asset.id)}`)
  }

  return (
    <div className="flex flex-col gap-[18px]">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 max-w-[720px]">
          <h1 className="text-[22px] leading-[1.35] font-bold text-[var(--color-text-primary)]">
            {t('title')}
          </h1>
          <p className="mt-[3px] text-[13px] text-[var(--color-text-muted)]">
            {t('subtitle')}
          </p>
        </div>
        {canManage ? (
          <div className="flex shrink-0 flex-wrap gap-2">
            <Button asChild className="h-9 px-3.5 text-[13px]">
              <Link to="/assets/new">
                <Plus className="size-4" aria-hidden="true" />
                <span>{t('add')}</span>
              </Link>
            </Button>
          </div>
        ) : null}
      </header>

      {!canManage ? (
        <Alert
          variant="info"
          role="note"
          className="items-start gap-2.5 rounded-[var(--radius-md)] px-3 py-2.5 text-[12.5px] leading-[1.6]"
        >
          <Eye className="size-4" aria-hidden="true" />
          <span>{t('viewerReadonly')}</span>
        </Alert>
      ) : null}

      <section className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-surface-default)]">
        <AssetFilterBar
          compact
          values={filterValues}
          categories={categories}
          onChange={handleFiltersChange}
          onClear={handleClearFilters}
        />

        {assetsQuery.isError ? (
          <div className="p-4">
            <ErrorState
              title={t('errorTitle')}
              message={t('errorMessage')}
              retryLabel={t('retry')}
              onRetry={() => void assetsQuery.refetch()}
            />
          </div>
        ) : null}

        {assetsQuery.isLoading ? (
          <LoadingState label={t('loading')} rows={10} className="p-3.5" />
        ) : null}

        {!assetsQuery.isLoading &&
        !assetsQuery.isError &&
        data &&
        items.length === 0 ? (
          <AssetsEmptyState
            filtered={hasFilters}
            canManage={canManage}
            onClearFilters={handleClearFilters}
          />
        ) : null}

        {!assetsQuery.isLoading &&
        !assetsQuery.isError &&
        data &&
        items.length > 0 ? (
          <>
            <AssetsTable
              assets={items}
              canManage={canManage}
              sort={explicitSort}
              order={explicitOrder}
              onSort={handleSort}
              onDelete={setDeleteAsset}
              onViewDetails={handleViewDetails}
            />
            <PaginationControls
              page={meta?.page ?? 1}
              pageCount={pageCount}
              onPageChange={handlePageChange}
              range={{ from: fromRow, to: toRow, total: meta?.total ?? 0 }}
              labels={{
                label: t('pagination.label'),
                previous: t('pagination.previous'),
                next: t('pagination.next'),
                goToPage: (targetPage) =>
                  t('pagination.goToPage', { page: targetPage }),
                range: (rangeValues) => t('range', rangeValues),
              }}
              variant="bar"
              showNavigationWhenSinglePage
            />
          </>
        ) : null}
      </section>

      {deleteAsset ? (
        <DeleteAssetDialog
          key={deleteAsset.id}
          open
          asset={deleteAsset}
          onOpenChange={(open) => {
            if (!open) {
              setDeleteAsset(null)
            }
          }}
        />
      ) : null}
    </div>
  )
}
