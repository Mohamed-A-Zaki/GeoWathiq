import { useEffect, useMemo, useState } from 'react'
import { PackageOpen, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router'
import { useCategories } from '@/features/categories'
import {
  AssetFilterBar,
  type AssetFilterValues,
} from '@/shared/components/asset-filter-bar'
import { ListPagination } from '@/shared/components/list-pagination'
import { formatNumber } from '@/shared/i18n/formatters'
import { ASSET_STATUS_VALUES } from '@/shared/lib/asset-status'
import { useSessionStore } from '@/shared/stores/session.store'
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert'
import { Button } from '@/shared/ui/button'
import { useAssets } from '../api/useAssets'
import { AssetsTable, AssetsTableSkeleton } from '../components/AssetsTable'
import { DeleteAssetDialog } from '../components/DeleteAssetDialog'
import type {
  AssetListItem,
  AssetListParams,
  AssetSortField,
  AssetSortOrder,
  AssetStatus,
} from '../types'

const DEFAULT_PAGE = 1
const DEFAULT_PAGE_SIZE = 10
const DEFAULT_SORT: AssetSortField = 'createdAt'
const DEFAULT_ORDER: AssetSortOrder = 'desc'
const SORT_FIELDS: readonly AssetSortField[] = [
  'assetNumber',
  'name',
  'createdAt',
]
const SORT_ORDERS: readonly AssetSortOrder[] = ['asc', 'desc']

function parsePositiveInteger(value: string | null): number | null {
  if (!value) {
    return null
  }

  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null
}

function parseSort(value: string | null): AssetSortField {
  return SORT_FIELDS.includes(value as AssetSortField)
    ? (value as AssetSortField)
    : DEFAULT_SORT
}

function parseOrder(value: string | null): AssetSortOrder {
  return SORT_ORDERS.includes(value as AssetSortOrder)
    ? (value as AssetSortOrder)
    : DEFAULT_ORDER
}

function parseStatus(value: string | null): AssetStatus | '' {
  return (ASSET_STATUS_VALUES as readonly string[]).includes(value ?? '')
    ? (value as AssetStatus)
    : ''
}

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
 * Asset registry list: search, filters, sorting, and pagination in the URL,
 * plus admin create, edit, and delete entry points (PRD-022, PRD-023,
 * ARCH-035, DS-016).
 */
export function AssetListPage() {
  const { t, i18n } = useTranslation('assets')
  const [searchParams, setSearchParams] = useSearchParams()
  const page = parsePositiveInteger(searchParams.get('page')) ?? DEFAULT_PAGE
  const search = searchParams.get('search') ?? ''
  const categoryId = searchParams.get('categoryId') ?? ''
  const status = parseStatus(searchParams.get('status'))
  const sort = parseSort(searchParams.get('sort'))
  const order = parseOrder(searchParams.get('order'))
  const canManage = useSessionStore(
    (state) => state.user?.role === 'system_admin',
  )
  const [deleteAsset, setDeleteAsset] = useState<AssetListItem | null>(null)
  const categoriesQuery = useCategories()
  const categories = useMemo(
    () => (categoriesQuery.data ?? []).map(({ id, name }) => ({ id, name })),
    [categoriesQuery.data],
  )
  const params = useMemo<AssetListParams>(
    () => ({
      page,
      pageSize: DEFAULT_PAGE_SIZE,
      sort,
      order,
      ...(search ? { search } : {}),
      ...(categoryId ? { categoryId } : {}),
      ...(status ? { status } : {}),
    }),
    [categoryId, order, page, search, sort, status],
  )
  const assetsQuery = useAssets(params)
  const data = assetsQuery.data
  const pageCount = data
    ? Math.max(1, Math.ceil(data.total / data.pageSize))
    : 1
  const from =
    data && data.items.length > 0 ? (data.page - 1) * data.pageSize + 1 : 0
  const to =
    data && data.items.length > 0
      ? (data.page - 1) * data.pageSize + data.items.length
      : 0
  const hasFilters = Boolean(search.trim() || categoryId || status)

  // A stale or hand-edited page beyond the last one falls back to the last
  // page so the list never shows an empty page for existing assets.
  useEffect(() => {
    if (!data || page <= pageCount) {
      return
    }

    const next = new URLSearchParams(searchParams)
    if (pageCount === DEFAULT_PAGE) {
      next.delete('page')
    } else {
      next.set('page', String(pageCount))
    }
    setSearchParams(next, { replace: true })
  }, [data, page, pageCount, searchParams, setSearchParams])

  function handleFiltersChange(values: AssetFilterValues) {
    const next = new URLSearchParams(searchParams)
    setOrDelete(next, 'search', values.search.trim() || null)
    setOrDelete(next, 'categoryId', values.categoryId || null)
    setOrDelete(next, 'status', values.status || null)
    next.delete('page')
    setSearchParams(next, { replace: true })
  }

  function handleClearFilters() {
    const next = new URLSearchParams(searchParams)
    next.delete('search')
    next.delete('categoryId')
    next.delete('status')
    next.delete('page')
    setSearchParams(next, { replace: true })
  }

  function handleSort(field: AssetSortField) {
    const nextOrder: AssetSortOrder =
      sort === field ? (order === 'asc' ? 'desc' : 'asc') : 'asc'
    const next = new URLSearchParams(searchParams)

    if (field === DEFAULT_SORT && nextOrder === DEFAULT_ORDER) {
      next.delete('sort')
      next.delete('order')
    } else {
      next.set('sort', field)
      next.set('order', nextOrder)
    }

    next.delete('page')
    setSearchParams(next, { replace: true })
  }

  function handlePageChange(nextPage: number) {
    const clamped = Math.min(Math.max(1, nextPage), pageCount)
    const next = new URLSearchParams(searchParams)
    setOrDelete(next, 'page', clamped === DEFAULT_PAGE ? null : String(clamped))
    setSearchParams(next)
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">{t('title')}</h1>
          <p className="text-muted-foreground">{t('subtitle')}</p>
          {data && data.total > 0 && data.items.length > 0 ? (
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {t('range', {
                from: formatNumber(from, undefined, i18n.language),
                to: formatNumber(to, undefined, i18n.language),
                total: formatNumber(data.total, undefined, i18n.language),
              })}
            </p>
          ) : null}
        </div>
        {canManage ? (
          <Button asChild>
            <Link to="/assets/new">
              <Plus aria-hidden="true" />
              <span>{t('add')}</span>
            </Link>
          </Button>
        ) : null}
      </header>

      <AssetFilterBar
        search={search}
        categoryId={categoryId}
        status={status}
        categories={categories}
        onChange={handleFiltersChange}
        onClear={handleClearFilters}
      />

      {assetsQuery.isError ? (
        <Alert variant="error">
          <AlertTitle>{t('errorTitle')}</AlertTitle>
          <AlertDescription>
            <span>{t('errorMessage')}</span>
            <Button
              type="button"
              variant="link"
              className="h-auto p-0"
              onClick={() => void assetsQuery.refetch()}
            >
              {t('retry')}
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      {assetsQuery.isLoading ? (
        <>
          <span role="status" className="sr-only">
            {t('loading')}
          </span>
          <AssetsTableSkeleton />
        </>
      ) : null}

      {!assetsQuery.isLoading &&
      !assetsQuery.isError &&
      data &&
      data.items.length === 0 ? (
        <EmptyState
          canManage={canManage}
          hasFilters={hasFilters}
          onClear={handleClearFilters}
        />
      ) : null}

      {!assetsQuery.isLoading &&
      !assetsQuery.isError &&
      data &&
      data.items.length > 0 ? (
        <div className="flex flex-col gap-4">
          <AssetsTable
            assets={data.items}
            canManage={canManage}
            sort={sort}
            order={order}
            onSort={handleSort}
            onDelete={setDeleteAsset}
          />
          <ListPagination
            page={data.page}
            pageCount={pageCount}
            onPageChange={handlePageChange}
            labels={{
              label: t('pagination.label'),
              previous: t('pagination.previous'),
              next: t('pagination.next'),
              goToPage: (page) => t('pagination.goToPage', { page }),
            }}
          />
        </div>
      ) : null}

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

interface EmptyStateProps {
  canManage: boolean
  hasFilters: boolean
  onClear: () => void
}

function EmptyState({ canManage, hasFilters, onClear }: EmptyStateProps) {
  const { t } = useTranslation('assets')
  const message = hasFilters
    ? t('emptyFiltered')
    : canManage
      ? t('empty')
      : t('emptyViewer')

  return (
    <div
      role="status"
      className="flex flex-col items-center gap-3 rounded-[var(--radius-md)] border border-dashed p-8 text-center text-sm text-muted-foreground"
    >
      <PackageOpen aria-hidden="true" className="size-8" />
      <p>{message}</p>
      {hasFilters ? (
        <Button
          type="button"
          variant="link"
          className="h-auto p-0"
          onClick={onClear}
        >
          {t('clearFilters')}
        </Button>
      ) : canManage ? (
        <Button asChild>
          <Link to="/assets/new">
            <Plus aria-hidden="true" />
            <span>{t('add')}</span>
          </Link>
        </Button>
      ) : null}
    </div>
  )
}
