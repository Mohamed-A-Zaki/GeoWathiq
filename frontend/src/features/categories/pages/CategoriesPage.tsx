import { useEffect, useMemo, useState } from 'react'
import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { ListPagination } from '@/shared/components/list-pagination'
import { formatNumber } from '@/shared/i18n/formatters'
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert'
import { Button } from '@/shared/ui/button'
import { useCategoriesPage } from '../api/useCategories'
import {
  CategoriesTable,
  CategoriesTableSkeleton,
} from '../components/CategoriesTable'
import { CategoryDialog } from '../components/CategoryDialog'
import { DeleteCategoryDialog } from '../components/DeleteCategoryDialog'
import type {
  Category,
  CategoryListParams,
  CategorySortField,
  CategorySortOrder,
} from '../types'

const DEFAULT_PAGE = 1
const DEFAULT_PAGE_SIZE = 10
const DEFAULT_SORT: CategorySortField = 'createdAt'
const DEFAULT_ORDER: CategorySortOrder = 'desc'
const SORT_FIELDS: readonly CategorySortField[] = ['name', 'createdAt']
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
 * Admin-only category management screen: list, create, rename, describe, and
 * delete, with the in-use refusal shown (PRD-015, PRD-016, PRD-019, PRD-036).
 */
export function CategoriesPage() {
  const { t, i18n } = useTranslation('categories')
  const [searchParams, setSearchParams] = useSearchParams()
  const page = parsePositiveInteger(searchParams.get('page')) ?? DEFAULT_PAGE
  const sort = parseSort(searchParams.get('sort'))
  const order = parseOrder(searchParams.get('order'))
  const params = useMemo<CategoryListParams>(
    () => ({
      page,
      pageSize: DEFAULT_PAGE_SIZE,
      sort,
      order,
    }),
    [order, page, sort],
  )
  const { data, isLoading, isError, refetch } = useCategoriesPage(params)

  const [createOpen, setCreateOpen] = useState(false)
  const [editCategory, setEditCategory] = useState<Category | null>(null)
  const [deleteCategory, setDeleteCategory] = useState<Category | null>(null)

  const pageCount = data
    ? Math.max(1, Math.ceil(data.total / data.pageSize))
    : 1
  const from =
    data && data.items.length > 0 ? (data.page - 1) * data.pageSize + 1 : 0
  const to =
    data && data.items.length > 0
      ? (data.page - 1) * data.pageSize + data.items.length
      : 0

  // A stale or hand-edited page beyond the last one falls back to the last
  // page so the list never shows an empty page for existing categories.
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
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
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
        <Button type="button" onClick={() => setCreateOpen(true)}>
          <Plus className="size-4" aria-hidden="true" />
          <span>{t('add')}</span>
        </Button>
      </header>

      {isError ? (
        <Alert variant="error">
          <AlertTitle>{t('errorTitle')}</AlertTitle>
          <AlertDescription>
            <span>{t('errorMessage')}</span>
            <Button
              type="button"
              variant="link"
              className="h-auto p-0"
              onClick={() => void refetch()}
            >
              {t('retry')}
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      {isLoading ? <CategoriesTableSkeleton /> : null}

      {!isLoading && !isError && data && data.items.length === 0 ? (
        <div className="rounded-[var(--radius-md)] border border-dashed p-8 text-center text-sm text-muted-foreground">
          {t('empty')}
        </div>
      ) : null}

      {!isLoading && !isError && data && data.items.length > 0 ? (
        <div className="flex flex-col gap-4">
          <CategoriesTable
            categories={data.items}
            sort={sort}
            order={order}
            onSort={handleSort}
            onEdit={setEditCategory}
            onDelete={setDeleteCategory}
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
