import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
} from '@tanstack/react-table'
import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import { BidiText } from '@/shared/components/layout/BidiText'
import { SortableHeader } from '@/shared/components/list/SortableHeader'
import { getCurrentLanguage } from '@/shared/i18n'
import { formatDate } from '@/shared/i18n/formatters'
import { Button } from '@/shared/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu'
import {
  Table,
  TableBody,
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

/**
 * Bilingual category table (PRD-015, PRD-016, PRD-036, DS-035, DS-037). Both
 * names are visible; the active-language name and the created date are the
 * sortable columns. The description is visually truncated while its full text
 * stays in the DOM for assistive technology.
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
          <BidiText className="block text-start font-medium">
            {getValue<string>()}
          </BidiText>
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
          <BidiText className="block text-start">{getValue<string>()}</BidiText>
        ),
      },
      {
        accessorKey: 'description',
        header: () => t('columns.description'),
        cell: ({ getValue }) => {
          const description = getValue<string | null>()

          if (!description) {
            return (
              <span className="text-muted-foreground">
                {t('noDescription')}
              </span>
            )
          }

          return (
            <span
              className="block max-w-[16rem] truncate text-muted-foreground"
              title={description}
            >
              {description}
            </span>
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
    <div className="overflow-hidden rounded-[var(--radius-md)] border bg-[var(--color-surface-default)]">
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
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
  const currentLanguage = getCurrentLanguage()

  return (
    <DropdownMenu dir={currentLanguage === 'ar' ? 'rtl' : 'ltr'}>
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
