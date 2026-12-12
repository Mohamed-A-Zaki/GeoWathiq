import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
} from '@tanstack/react-table'
import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import { SortableHeader } from '@/shared/components/sortable-header'
import { formatDate } from '@/shared/i18n/formatters'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/table'
import { Button } from '@/shared/ui/button'
import { Skeleton } from '@/shared/ui/skeleton'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu'
import type { Category, CategorySortField, CategorySortOrder } from '../types'

const SORT_FIELDS: readonly CategorySortField[] = ['name', 'createdAt']

interface CategoriesTableProps {
  categories: Category[]
  sort: CategorySortField
  order: CategorySortOrder
  onSort: (field: CategorySortField) => void
  onEdit: (category: Category) => void
  onDelete: (category: Category) => void
}

/** Loading placeholder that mirrors the category table shape. */
export function CategoriesTableSkeleton() {
  return (
    <div className="flex flex-col gap-2" aria-hidden="true">
      {Array.from({ length: 5 }).map((_, index) => (
        <Skeleton key={index} className="h-11 w-full" />
      ))}
    </div>
  )
}

/** Read-only category table with per-row actions (PRD-015, PRD-016, PRD-036). */
export function CategoriesTable({
  categories,
  sort,
  order,
  onSort,
  onEdit,
  onDelete,
}: CategoriesTableProps) {
  const { t, i18n } = useTranslation('categories')

  const columns = useMemo<ColumnDef<Category>[]>(
    () => [
      {
        accessorKey: 'name',
        header: () => (
          <SortableHeader
            label={t('columns.name')}
            ariaLabel={t('sort.label', { column: t('columns.name') })}
            active={sort === 'name'}
            order={order}
            onSort={() => onSort('name')}
          />
        ),
      },
      {
        accessorKey: 'description',
        header: () => t('columns.description'),
        cell: ({ getValue }) => {
          const description = getValue<string | null>()

          return (
            <span className="text-muted-foreground">{description ?? ''}</span>
          )
        },
      },
      {
        accessorKey: 'createdAt',
        header: () => (
          <SortableHeader
            label={t('columns.createdAt')}
            ariaLabel={t('sort.label', { column: t('columns.createdAt') })}
            active={sort === 'createdAt'}
            order={order}
            onSort={() => onSort('createdAt')}
          />
        ),
        cell: ({ getValue }) => (
          <span className="text-muted-foreground">
            {formatDate(getValue<string>(), undefined, i18n.language)}
          </span>
        ),
      },
      {
        id: 'actions',
        header: () => <span className="sr-only">{t('columns.actions')}</span>,
        cell: ({ row }) => (
          <CategoryRowActions
            category={row.original}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ),
      },
    ],
    [t, i18n.language, onEdit, onDelete, onSort, order, sort],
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
    <div className="overflow-hidden rounded-[var(--radius-md)] border bg-[var(--color-surface-default)]">
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => {
                const sortField = sortFieldForColumn(header.column.id)
                const ariaSort = sortField
                  ? sortField === sort
                    ? order === 'asc'
                      ? 'ascending'
                      : 'descending'
                    : 'none'
                  : undefined

                return (
                  <TableHead key={header.id} aria-sort={ariaSort}>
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
            <TableRow key={row.id}>
              {row.getVisibleCells().map((cell) => (
                <TableCell key={cell.id}>
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

function sortFieldForColumn(columnId: string): CategorySortField | null {
  return SORT_FIELDS.includes(columnId as CategorySortField)
    ? (columnId as CategorySortField)
    : null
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
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t('columns.actions')}
        >
          <MoreHorizontal aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => onEdit(category)}>
          <Pencil aria-hidden="true" />
          {t('actions.edit')}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onSelect={() => onDelete(category)}
        >
          <Trash2 aria-hidden="true" />
          {t('actions.delete')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
