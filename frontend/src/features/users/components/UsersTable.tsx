import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
} from '@tanstack/react-table'
import { KeyRound, MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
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
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Skeleton } from '@/shared/ui/skeleton'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu'
import {
  roleLabelKey,
  type User,
  type UserRole,
  type UserSortField,
  type UserSortOrder,
} from '../types'
import { getCurrentLanguage } from '@/shared/i18n'

const SORT_FIELDS: readonly UserSortField[] = ['name', 'createdAt']

interface UsersTableProps {
  users: User[]
  sort: UserSortField
  order: UserSortOrder
  onSort: (field: UserSortField) => void
  onEdit: (user: User) => void
  onResetPassword: (user: User) => void
  onDelete: (user: User) => void
}

/** Loading placeholder that mirrors the account table shape. */
export function UsersTableSkeleton() {
  return (
    <div className="flex flex-col gap-2" aria-hidden="true">
      {Array.from({ length: 5 }).map((_, index) => (
        <Skeleton key={index} className="h-11 w-full" />
      ))}
    </div>
  )
}

/** Read-only account table with per-row actions (PRD-012). */
export function UsersTable({
  users,
  sort,
  order,
  onSort,
  onEdit,
  onResetPassword,
  onDelete,
}: UsersTableProps) {
  const { t, i18n } = useTranslation('common')

  const columns = useMemo<ColumnDef<User>[]>(
    () => [
      {
        accessorKey: 'name',
        header: () => (
          <SortableHeader
            label={t('users.columns.name')}
            ariaLabel={t('users.sort.label', {
              column: t('users.columns.name'),
            })}
            active={sort === 'name'}
            order={order}
            onSort={() => onSort('name')}
          />
        ),
      },
      {
        accessorKey: 'email',
        header: () => t('users.columns.email'),
        cell: ({ getValue }) => (
          <span className="block text-start">{getValue<string>()}</span>
        ),
      },
      {
        accessorKey: 'role',
        header: () => t('users.columns.role'),
        cell: ({ getValue }) => (
          <Badge variant="secondary">
            {t(roleLabelKey(getValue<UserRole>()))}
          </Badge>
        ),
      },
      {
        accessorKey: 'createdAt',
        header: () => (
          <SortableHeader
            label={t('users.columns.createdAt')}
            ariaLabel={t('users.sort.label', {
              column: t('users.columns.createdAt'),
            })}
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
        header: () => (
          <span className="sr-only">{t('users.columns.actions')}</span>
        ),
        cell: ({ row }) => (
          <UserRowActions
            user={row.original}
            onEdit={onEdit}
            onResetPassword={onResetPassword}
            onDelete={onDelete}
          />
        ),
      },
    ],
    [t, i18n.language, onEdit, onResetPassword, onDelete, onSort, order, sort],
  )

  // TanStack Table opts out of React Compiler memoization by design; its
  // accessor functions are read during render only.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: users,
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

function sortFieldForColumn(columnId: string): UserSortField | null {
  return SORT_FIELDS.includes(columnId as UserSortField)
    ? (columnId as UserSortField)
    : null
}

interface UserRowActionsProps {
  user: User
  onEdit: (user: User) => void
  onResetPassword: (user: User) => void
  onDelete: (user: User) => void
}

function UserRowActions({
  user,
  onEdit,
  onResetPassword,
  onDelete,
}: UserRowActionsProps) {
  const { t } = useTranslation('common')
  const currentLanguage = getCurrentLanguage()

  return (
    <DropdownMenu dir={currentLanguage === 'ar' ? 'rtl' : 'ltr'}>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t('users.columns.actions')}
        >
          <MoreHorizontal aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => onEdit(user)}>
          <Pencil aria-hidden="true" />
          {t('users.actions.edit')}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => onResetPassword(user)}>
          <KeyRound aria-hidden="true" />
          {t('users.actions.resetPassword')}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={() => onDelete(user)}>
          <Trash2 aria-hidden="true" />
          {t('users.actions.delete')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
