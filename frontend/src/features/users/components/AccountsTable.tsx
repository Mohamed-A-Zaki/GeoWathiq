import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
} from '@tanstack/react-table'
import { KeyRound, MoreHorizontal, Pencil } from 'lucide-react'
import { BidiText } from '@/shared/components/layout/BidiText'
import { SortableHeader } from '@/shared/components/list/SortableHeader'
import { StatusBadge } from '@/shared/components/StatusBadge'
import { getCurrentLanguage } from '@/shared/i18n'
import { formatDate } from '@/shared/i18n/formatters'
import { roleLabelKey } from '@/shared/lib/roles'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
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
import type {
  User,
  UserRole,
  UserSortField,
  UserSortOrder,
  UserStatus,
} from '../types'

const SORT_FIELDS: readonly UserSortField[] = ['name', 'created_at']

interface AccountsTableProps {
  users: User[]
  sort: UserSortField
  order: UserSortOrder
  onSort: (field: UserSortField) => void
  onEdit: (user: User) => void
  onResetPassword: (user: User) => void
}

/**
 * Account table with sortable full name and created date, read-only role and
 * status cells, and row actions for editing or resetting a password (PRD-036,
 * PRD-047). There is no account delete action (PRD-003).
 */
export function AccountsTable({
  users,
  sort,
  order,
  onSort,
  onEdit,
  onResetPassword,
}: AccountsTableProps) {
  const { t, i18n } = useTranslation('users')
  const { t: tCommon } = useTranslation('common')

  const columns = useMemo<ColumnDef<User>[]>(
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
        accessorKey: 'username',
        header: () => t('columns.username'),
        cell: ({ getValue }) => (
          <BidiText className="block text-start">{getValue<string>()}</BidiText>
        ),
      },
      {
        accessorKey: 'role',
        header: () => t('columns.role'),
        cell: ({ getValue }) => (
          <Badge variant="secondary">
            {tCommon(roleLabelKey(getValue<UserRole>()))}
          </Badge>
        ),
      },
      {
        accessorKey: 'status',
        header: () => t('columns.status'),
        cell: ({ getValue }) => <StatusBadge status={getValue<UserStatus>()} />,
      },
      {
        id: 'created_at',
        accessorFn: (user) => user.createdAt,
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
          <AccountRowActions
            user={row.original}
            onEdit={onEdit}
            onResetPassword={onResetPassword}
          />
        ),
      },
    ],
    [t, tCommon, i18n.language, onEdit, onResetPassword, onSort, order, sort],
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

interface AccountRowActionsProps {
  user: User
  onEdit: (user: User) => void
  onResetPassword: (user: User) => void
}

function AccountRowActions({
  user,
  onEdit,
  onResetPassword,
}: AccountRowActionsProps) {
  const { t } = useTranslation('users')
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
        <DropdownMenuItem onSelect={() => onEdit(user)}>
          <Pencil aria-hidden="true" />
          {t('actions.edit')}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => onResetPassword(user)}>
          <KeyRound aria-hidden="true" />
          {t('actions.resetPassword')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
