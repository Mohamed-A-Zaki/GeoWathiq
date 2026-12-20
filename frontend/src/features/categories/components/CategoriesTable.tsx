import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
} from '@tanstack/react-table'
import { Pencil, Trash2 } from 'lucide-react'
import { BidiText } from '@/shared/components/layout/BidiText'
import { SortableHeader } from '@/shared/components/list/SortableHeader'
import { getCurrentLanguage } from '@/shared/i18n'
import { formatDate, formatNumber } from '@/shared/i18n/formatters'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { RowActionTooltip } from '@/shared/ui/tooltip'
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/table'
import type { Category, CategorySortField, CategorySortOrder } from '../types'

interface CategoriesTableProps {
  categories: Category[]
  sort: CategorySortField
  order: CategorySortOrder
  onSort: (field: CategorySortField) => void
  onEdit: (category: Category) => void
  onDelete: (category: Category) => void
}

const HEADER_CELL_CLASS =
  'h-auto border-b border-[var(--color-border-default)] bg-[var(--color-surface-subtle)] px-3 py-2.5 text-[12px] font-semibold whitespace-nowrap text-[var(--color-text-secondary)]'

const BODY_CELL_CLASS = 'px-3 py-2.5 align-middle'

/**
 * Bilingual category table (PRD-015, PRD-016, PRD-036, DS-035, DS-037,
 * DS-040). Columns follow the approved prototype: Arabic name, English name,
 * wrapping description, assets count with its use-count badge, Riyadh
 * `DD/MM/YYYY` created date, and inline edit and delete icon actions. The
 * active-language name and the created date are the sortable columns.
 */
export function CategoriesTable({
  categories,
  sort,
  order,
  onSort,
  onEdit,
  onDelete,
}: CategoriesTableProps) {
  const { t, i18n } = useTranslation('categories')
  const activeNameColumn = getCurrentLanguage() === 'ar' ? 'nameAr' : 'nameEn'

  const columns = useMemo<ColumnDef<Category>[]>(
    () => [
      {
        accessorKey: 'nameAr',
        header: () =>
          activeNameColumn === 'nameAr' ? (
            <SortableHeader
              label={t('columns.nameAr')}
              ariaLabel={t('sort.label', { column: t('columns.nameAr') })}
              active={sort === 'name'}
              order={order}
              onSort={() => onSort('name')}
            />
          ) : (
            t('columns.nameAr')
          ),
        cell: ({ getValue }) => (
          <div className="text-start font-semibold text-[var(--color-text-primary)]">
            <BidiText>{getValue<string>()}</BidiText>
          </div>
        ),
      },
      {
        accessorKey: 'nameEn',
        header: () =>
          activeNameColumn === 'nameEn' ? (
            <SortableHeader
              label={t('columns.nameEn')}
              ariaLabel={t('sort.label', { column: t('columns.nameEn') })}
              active={sort === 'name'}
              order={order}
              onSort={() => onSort('name')}
            />
          ) : (
            t('columns.nameEn')
          ),
        cell: ({ getValue }) => (
          <div className="text-start font-medium text-[var(--color-text-primary)]">
            <BidiText>{getValue<string>()}</BidiText>
          </div>
        ),
      },
      {
        accessorKey: 'description',
        header: () => t('columns.description'),
        cell: ({ getValue }) => {
          const description = getValue<string | null>()

          if (!description) {
            return (
              <span className="text-[11.5px] text-[var(--color-text-muted)]">
                <span aria-hidden="true">—</span>
                <span className="sr-only">{t('noDescription')}</span>
              </span>
            )
          }

          return (
            <span className="block max-w-[260px] whitespace-normal text-[var(--color-text-primary)]">
              {description}
            </span>
          )
        },
      },
      {
        accessorKey: 'assetCount',
        header: () => t('columns.assets'),
        cell: ({ getValue }) => {
          const assetCount = getValue<number>()
          const inUse = assetCount > 0

          return (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[12px] font-semibold text-[var(--color-text-primary)] tabular-nums">
                {formatNumber(assetCount, undefined, i18n.language)}
              </span>
              <Badge variant={inUse ? 'neutral' : 'active'}>
                {inUse ? t('inUse') : t('notInUse')}
              </Badge>
            </div>
          )
        },
      },
      {
        id: 'created_at',
        accessorFn: (category) => category.createdAt,
        header: () => (
          <SortableHeader
            label={t('columns.createdAt')}
            ariaLabel={t('sort.label', { column: t('columns.createdAt') })}
            active={sort === 'created_at'}
            order={order}
            onSort={() => onSort('created_at')}
          />
        ),
        cell: ({ getValue }) => (
          <span className="text-[12px] whitespace-nowrap text-[var(--color-text-muted)] tabular-nums">
            {formatDate(getValue<string>(), undefined, i18n.language)}
          </span>
        ),
      },
      {
        id: 'actions',
        header: () => t('columns.actions'),
        cell: ({ row }) => (
          <CategoryRowActions
            category={row.original}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ),
      },
    ],
    [t, i18n.language, activeNameColumn, onEdit, onDelete, onSort, order, sort],
  )

  // TanStack Table opts out of React Compiler memoization by design; its
  // accessor functions are read during render only.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: categories,
    columns,
    getCoreRowModel: getCoreRowModel(),
  })

  return (
    <Table className="w-full min-w-[720px] border-collapse text-[13px]">
      <TableCaption className="sr-only">{t('tableCaption')}</TableCaption>
      <TableHeader>
        {table.getHeaderGroups().map((headerGroup) => (
          <TableRow
            key={headerGroup.id}
            className="border-b border-[var(--color-border-default)] hover:bg-transparent"
          >
            {headerGroup.headers.map((header) => {
              const sortField = sortFieldForColumn(
                header.column.id,
                activeNameColumn,
              )
              const ariaSort = sortField
                ? sortField === sort
                  ? order === 'asc'
                    ? 'ascending'
                    : 'descending'
                  : 'none'
                : undefined

              return (
                <TableHead
                  key={header.id}
                  scope="col"
                  aria-sort={ariaSort}
                  className={HEADER_CELL_CLASS}
                >
                  {header.isPlaceholder
                    ? null
                    : flexRender(
                        header.column.columnDef.header,
                        header.getContext(),
                      )}
                </TableHead>
              )
            })}
          </TableRow>
        ))}
      </TableHeader>
      <TableBody>
        {table.getRowModel().rows.map((row) => (
          <TableRow
            key={row.id}
            className="border-b border-[var(--color-neutral-200)] last:border-b-0 hover:bg-[var(--color-surface-subtle)]"
          >
            {row.getVisibleCells().map((cell) => (
              <TableCell key={cell.id} className={BODY_CELL_CLASS}>
                {flexRender(cell.column.columnDef.cell, cell.getContext())}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

function sortFieldForColumn(
  columnId: string,
  activeNameColumn: 'nameAr' | 'nameEn',
): CategorySortField | null {
  if (columnId === 'created_at') {
    return 'created_at'
  }

  if (columnId === activeNameColumn) {
    return 'name'
  }

  return null
}

interface CategoryRowActionsProps {
  category: Category
  onEdit: (category: Category) => void
  onDelete: (category: Category) => void
}

function CategoryRowActions({
  category,
  onEdit,
  onDelete,
}: CategoryRowActionsProps) {
  const { t } = useTranslation('categories')

  return (
    <div className="flex justify-start gap-1">
      <RowActionTooltip label={t('actions.edit')}>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="size-[34px] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-text-primary)]"
          aria-label={t('actions.edit')}
          onClick={() => onEdit(category)}
        >
          <Pencil className="size-4" aria-hidden="true" />
        </Button>
      </RowActionTooltip>
      <RowActionTooltip label={t('actions.delete')}>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="size-[34px] text-[var(--color-danger-700)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-danger-700)]"
          aria-label={t('actions.delete')}
          onClick={() => onDelete(category)}
        >
          <Trash2 className="size-4" aria-hidden="true" />
        </Button>
      </RowActionTooltip>
    </div>
  )
}
