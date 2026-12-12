import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
} from '@tanstack/react-table'
import {
  ArrowDown,
  ArrowUp,
  ChevronsUpDown,
  MoreHorizontal,
  Pencil,
  Trash2,
} from 'lucide-react'
import { Link } from 'react-router'
import {
  StatusBadge,
  type StatusBadgeVariant,
} from '@/shared/components/status-badge'
import { formatAssetNumber, formatDate } from '@/shared/i18n/formatters'
import { ASSET_STATUS_OPTIONS } from '@/shared/lib/asset-status'
import { Button } from '@/shared/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu'
import { Skeleton } from '@/shared/ui/skeleton'
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/table'
import type {
  AssetListItem,
  AssetSortField,
  AssetSortOrder,
  AssetStatus,
} from '../types'

const SORT_FIELDS: readonly AssetSortField[] = [
  'assetNumber',
  'name',
  'createdAt',
]

const STATUS_VARIANTS: Record<AssetStatus, StatusBadgeVariant> = {
  good: 'good',
  needs_maintenance: 'maintenance',
  out_of_service: 'out',
}

interface AssetsTableProps {
  assets: AssetListItem[]
  canManage: boolean
  sort: AssetSortField
  order: AssetSortOrder
  onSort: (field: AssetSortField) => void
  onDelete: (asset: AssetListItem) => void
}

/** Loading placeholder that mirrors the asset table shape (DS-016). */
export function AssetsTableSkeleton() {
  return (
    <div className="flex flex-col gap-2" aria-hidden="true">
      {Array.from({ length: 5 }).map((_, index) => (
        <Skeleton key={index} className="h-11 w-full" />
      ))}
    </div>
  )
}

/** Compact asset table with server-side sorting and admin row actions (DS-016). */
export function AssetsTable({
  assets,
  canManage,
  sort,
  order,
  onSort,
  onDelete,
}: AssetsTableProps) {
  const { t, i18n } = useTranslation('assets')

  const columns = useMemo<ColumnDef<AssetListItem>[]>(() => {
    const definitions: ColumnDef<AssetListItem>[] = [
      {
        accessorKey: 'assetNumber',
        header: () => (
          <SortHeader
            field="assetNumber"
            label={t('columns.assetNumber')}
            sort={sort}
            order={order}
            onSort={onSort}
          />
        ),
        cell: ({ getValue }) => (
          <span
            // dir="ltr"
            className="font-mono"
          >
            {formatAssetNumber(getValue<string>())}
          </span>
        ),
      },
      {
        accessorKey: 'name',
        header: () => (
          <SortHeader
            field="name"
            label={t('columns.name')}
            sort={sort}
            order={order}
            onSort={onSort}
          />
        ),
      },
      {
        accessorKey: 'categoryName',
        header: () => t('columns.category'),
      },
      {
        accessorKey: 'status',
        header: () => t('columns.status'),
        cell: ({ getValue }) => {
          const status = getValue<AssetStatus>()
          const option = ASSET_STATUS_OPTIONS.find(
            (item) => item.value === status,
          )

          return (
            <StatusBadge
              status={STATUS_VARIANTS[status]}
              label={option ? t(option.labelKey, { ns: 'common' }) : status}
            />
          )
        },
      },
      {
        accessorKey: 'createdAt',
        header: () => (
          <SortHeader
            field="createdAt"
            label={t('columns.createdAt')}
            sort={sort}
            order={order}
            onSort={onSort}
          />
        ),
        cell: ({ getValue }) => (
          <span className="text-muted-foreground">
            {formatDate(getValue<string>(), undefined, i18n.language)}
          </span>
        ),
      },
    ]

    if (canManage) {
      definitions.push({
        id: 'actions',
        header: () => <span className="sr-only">{t('columns.actions')}</span>,
        cell: ({ row }) => (
          <AssetRowActions asset={row.original} onDelete={onDelete} />
        ),
      })
    }

    return definitions
  }, [canManage, i18n.language, onDelete, onSort, order, sort, t])

  // TanStack Table opts out of React Compiler memoization by design; its
  // accessor functions are read during render only.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: assets,
    columns,
    getCoreRowModel: getCoreRowModel(),
  })

  return (
    <div className="overflow-hidden rounded-[var(--radius-md)] border bg-[var(--color-surface-default)]">
      <Table>
        <TableCaption className="sr-only">{t('tableCaption')}</TableCaption>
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

function sortFieldForColumn(columnId: string): AssetSortField | null {
  return SORT_FIELDS.includes(columnId as AssetSortField)
    ? (columnId as AssetSortField)
    : null
}

interface SortHeaderProps {
  field: AssetSortField
  label: string
  sort: AssetSortField
  order: AssetSortOrder
  onSort: (field: AssetSortField) => void
}

function SortHeader({ field, label, sort, order, onSort }: SortHeaderProps) {
  const { t } = useTranslation('assets')
  const isActive = sort === field
  const Icon = !isActive
    ? ChevronsUpDown
    : order === 'asc'
      ? ArrowUp
      : ArrowDown

  return (
    <button
      type="button"
      className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] text-start font-medium"
      aria-label={t('sort.label', { column: label })}
      onClick={() => onSort(field)}
    >
      <span>{label}</span>
      <Icon
        className={
          isActive
            ? 'size-3.5 text-foreground'
            : 'size-3.5 text-muted-foreground'
        }
        aria-hidden="true"
      />
    </button>
  )
}

interface AssetRowActionsProps {
  asset: AssetListItem
  onDelete: (asset: AssetListItem) => void
}

function AssetRowActions({ asset, onDelete }: AssetRowActionsProps) {
  const { t } = useTranslation('assets')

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
        <DropdownMenuItem asChild>
          <Link to={`/assets/${asset.id}/edit`}>
            <Pencil aria-hidden="true" />
            {t('actions.edit')}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onSelect={() => onDelete(asset)}
        >
          <Trash2 aria-hidden="true" />
          {t('actions.delete')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
