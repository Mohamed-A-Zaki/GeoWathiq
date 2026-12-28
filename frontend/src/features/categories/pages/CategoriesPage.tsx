import {
  CompactManagementFilterBar,
  ManagementSelect,
} from '@/shared/components/filters/management-filter-bar'
import { useManagementFilters } from '@/shared/components/filters/use-management-filters'
import { CategoryCountRange } from '../components/CategoryCountRange'
import { validCounts } from '../countRange'
import { useEffect, useState } from 'react'
import { Plus, ShieldAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { EmptyState } from '@/shared/components/empty-state'
import { ErrorState } from '@/shared/components/error-state'
import { PaginationControls } from '@/shared/components/list/PaginationControls'
import { LoadingState } from '@/shared/components/loading-state'
import { PageHeader } from '@/shared/components/page-header'
import { normalizeLanguage } from '@/shared/i18n'
import { Alert, AlertDescription } from '@/shared/ui/alert'
import { Button } from '@/shared/ui/button'
import { useCategoriesPage } from '../api/useCategories'
import { CategoriesTable } from '../components/CategoriesTable'
import { CategoryDialog } from '../components/CategoryDialog'
import { DeleteCategoryDialog } from '../components/DeleteCategoryDialog'
import { categoriesErrorKey } from '../errorMessages'
import type {
  Category,
  CategoryListParams,
  CategorySortField,
  CategorySortOrder,
} from '../types'

const DEFAULT_PAGE = 1
const DEFAULT_PAGE_SIZE = 10
const DEFAULT_SORT: CategorySortField = 'created_at'
const DEFAULT_ORDER: CategorySortOrder = 'desc'
const SORT_FIELDS: readonly CategorySortField[] = ['name', 'created_at']
const SORT_ORDERS: readonly CategorySortOrder[] = ['asc', 'desc']

function parsePositiveInteger(value: string | null): number | null {
  if (!value) {
    return null
  }

  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null
}

function parseSort(value: string | null): CategorySortField {
  return SORT_FIELDS.includes(value as CategorySortField)
    ? (value as CategorySortField)
    : DEFAULT_SORT
}

function parseOrder(value: string | null): CategorySortOrder {
  return SORT_ORDERS.includes(value as CategorySortOrder)
    ? (value as CategorySortOrder)
    : DEFAULT_ORDER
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
 * System Admin-only category management screen (PRD-015, PRD-016, PRD-019,
 * PRD-036): a bilingual paginated list, create/edit dialogs, and a delete flow
 * that keeps in-use categories listed. The active UI language selects the name
 * column used for name sorting and the localized name shown in delete copy.
 */
export function CategoriesPage() {
  const { t, i18n } = useTranslation('categories')
  const { t: tValidation } = useTranslation('validation')
  const [searchParams, setSearchParams] = useSearchParams()
  const page = parsePositiveInteger(searchParams.get('page')) ?? DEFAULT_PAGE
  const sort = parseSort(searchParams.get('sort'))
  const order = parseOrder(searchParams.get('order'))
  const lang = normalizeLanguage(i18n.language)
  const controls = useManagementFilters([
    'minAssetCount',
    'maxAssetCount',
    'hasDescription',
  ])
  const rawCounts = {
    minAssetCount: searchParams.get('minAssetCount') ?? '',
    maxAssetCount: searchParams.get('maxAssetCount') ?? '',
  }
  const counts = validCounts(rawCounts)
    ? rawCounts
    : { minAssetCount: '', maxAssetCount: '' }
  const description = searchParams.get('hasDescription')
  const selected =
    description === 'true' || description === 'false' ? description : ''
  const filters = {
    ...controls.query,
    ...(counts.minAssetCount
      ? { minAssetCount: Number(counts.minAssetCount) }
      : {}),
    ...(counts.maxAssetCount
      ? { maxAssetCount: Number(counts.maxAssetCount) }
      : {}),
    ...(selected ? { hasDescription: selected === 'true' } : {}),
  }
  const filtered = Object.keys(filters).length > 0
  const params: CategoryListParams = {
    page,
    pageSize: DEFAULT_PAGE_SIZE,
    sort,
    order,
    lang,
    ...filters,
  }
  const { data, isLoading, isError, error, refetch } = useCategoriesPage(params)

  const [createOpen, setCreateOpen] = useState(false)
  const [editCategory, setEditCategory] = useState<Category | null>(null)
  const [deleteCategory, setDeleteCategory] = useState<Category | null>(null)

  const pageCount = data ? Math.max(1, data.meta.totalPages) : 1
  const itemCount = data?.items.length ?? 0
  const from =
    data && itemCount > 0 ? (data.meta.page - 1) * data.meta.pageSize + 1 : 0
  const to = data && itemCount > 0 ? from + itemCount - 1 : 0

  // The server clamps a requested page beyond the last page. Keep the URL in
  // sync with the clamped page from the response so pagination, reloads, and
  // the page after a delete all stay consistent without requesting an empty
  // page.
  useEffect(() => {
    if (!data) {
      return
    }

    const responsePage = data.meta.page
    if (responsePage === page) {
      return
    }

    const next = new URLSearchParams(searchParams)
    if (responsePage <= DEFAULT_PAGE) {
      next.delete('page')
    } else {
      next.set('page', String(responsePage))
    }
    setSearchParams(next, { replace: true })
  }, [data, page, searchParams, setSearchParams])

  const listErrorKey = isError ? categoriesErrorKey(error) : null
  const authErrorKey =
    listErrorKey === 'NOT_AUTHORIZED' || listErrorKey === 'UNAUTHORIZED'
      ? listErrorKey
      : null

  function handleSort(field: CategorySortField) {
    const nextOrder: CategorySortOrder =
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
    <div className="flex flex-col">
      <PageHeader
        title={t('title')}
        subtitle={t('subtitle')}
        action={
          <Button type="button" onClick={() => setCreateOpen(true)}>
            <Plus className="size-4" aria-hidden="true" />
            <span>{t('add')}</span>
          </Button>
        }
      />

      <CompactManagementFilterBar
        namespace="categories"
        controls={controls}
        total={data?.meta.total}
        criteria={{
          hasDescription: {
            label: t('filters.description'),
            value: selected ?? '',
            display:
              selected === 'true' ? t('filters.present') : t('filters.missing'),
          },
          minAssetCount: {
            label: t('filters.min'),
            value: counts.minAssetCount,
          },
          maxAssetCount: {
            label: t('filters.max'),
            value: counts.maxAssetCount,
          },
        }}
        validate={(draft) =>
          validCounts({
            minAssetCount: draft.minAssetCount ?? '',
            maxAssetCount: draft.maxAssetCount ?? '',
          })
        }
      >
        {(draft, change) => (
          <>
            <ManagementSelect
              label={t('filters.description')}
              all={t('filters.all')}
              value={draft.hasDescription}
              options={[
                { value: 'true', label: t('filters.present') },
                { value: 'false', label: t('filters.missing') },
              ]}
              onChange={(value) => change({ hasDescription: value })}
            />
            <CategoryCountRange
              value={{
                minAssetCount: draft.minAssetCount ?? '',
                maxAssetCount: draft.maxAssetCount ?? '',
              }}
              onChange={change}
            />
          </>
        )}
      </CompactManagementFilterBar>
      <div className="flex flex-col gap-[18px]">
        {authErrorKey ? (
          <Alert variant="error">
            <ShieldAlert aria-hidden="true" />
            <AlertDescription>{tValidation(authErrorKey)}</AlertDescription>
          </Alert>
        ) : null}

        {isError && !authErrorKey ? (
          <ErrorState
            title={t('errorTitle')}
            message={t('errorMessage')}
            retryLabel={t('retry')}
            onRetry={() => void refetch()}
          />
        ) : null}

        {isLoading ? (
          <LoadingState label={t('states.loading', { ns: 'common' })} />
        ) : null}

        {!isLoading && !isError && data && data.items.length === 0 ? (
          <EmptyState
            message={filtered ? t('filters.empty') : t('empty')}
            action={
              filtered ? (
                <Button variant="outline" onClick={controls.clear}>
                  {t('filters.clear')}
                </Button>
              ) : undefined
            }
          />
        ) : null}

        {!isLoading && !isError && data && data.items.length > 0 ? (
          <section className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-surface-default)]">
            <CategoriesTable
              categories={data.items}
              sort={sort}
              order={order}
              onSort={handleSort}
              onEdit={setEditCategory}
              onDelete={setDeleteCategory}
            />
            <PaginationControls
              page={data.meta.page}
              pageCount={pageCount}
              onPageChange={handlePageChange}
              range={{ from, to, total: data.meta.total }}
              labels={{
                label: t('pagination.label'),
                previous: t('pagination.previous'),
                next: t('pagination.next'),
                goToPage: (pageNumber) =>
                  t('pagination.goToPage', { page: pageNumber }),
                range: (values) => t('range', values),
              }}
              variant="bar"
              showNavigationWhenSinglePage
            />
          </section>
        ) : null}
      </div>

      {createOpen ? <CategoryDialog open onOpenChange={setCreateOpen} /> : null}

      {editCategory ? (
        <CategoryDialog
          key={editCategory.id}
          open
          category={editCategory}
          onOpenChange={(open) => {
            if (!open) {
              setEditCategory(null)
            }
          }}
        />
      ) : null}

      {deleteCategory ? (
        <DeleteCategoryDialog
          key={deleteCategory.id}
          open
          category={deleteCategory}
          onOpenChange={(open) => {
            if (!open) {
              setDeleteCategory(null)
            }
          }}
        />
      ) : null}
    </div>
  )
}
