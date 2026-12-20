import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
} from '@tanstack/react-table'
import { KeyRound, Pencil, Power } from 'lucide-react'
import { BidiText } from '@/shared/components/layout/BidiText'
import { SortableHeader } from '@/shared/components/list/SortableHeader'
import { StatusBadge } from '@/shared/components/StatusBadge'
import { formatDate } from '@/shared/i18n/formatters'
import { cn } from '@/shared/lib/cn'
import { roleLabelKey } from '@/shared/lib/roles'
import { useSessionStore } from '@/shared/stores/session.store'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { RowActionTooltip } from '@/shared/ui/tooltip'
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
  onToggleStatus: (user: User) => void
}

/**
 * Account table with sortable full name and created date, read-only role and
 * status cells, self badge, and prototype inline row actions for editing,
 * resetting a password, or toggling status (PRD-036, PRD-047, DS-040). There
 * is no account delete action (PRD-003).
 */
export function AccountsTable({
  users,
  sort,
  order,
  onSort,
  onEdit,
  onResetPassword,
  onToggleStatus,
}: AccountsTableProps) {
  const { t, i18n } = useTranslation('users')
  const { t: tCommon } = useTranslation('common')
  const currentUserId = useSessionStore((state) => state.user?.id)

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
        cell: ({ row }) => (
          <div className="flex flex-wrap items-center gap-1 font-semibold text-[var(--color-text-primary)]">
            <span>{row.original.name}</span>
            {row.original.id === currentUserId ? (
              <Badge variant="role">{t('selfBadge')}</Badge>
            ) : null}
          </div>
        ),
      },
      {
        accessorKey: 'username',
        header: () => t('columns.username'),
        cell: ({ getValue }) => (
          <div className="text-start whitespace-nowrap text-[13px] text-[var(--color-text-primary)] tabular-nums">
            <BidiText>{getValue<string>()}</BidiText>
          </div>
        ),
      },
      {
        accessorKey: 'role',
        header: () => t('columns.role'),
        cell: ({ getValue }) => {
          const role = getValue<UserRole>()

          return (
            <Badge variant={role === 'system_admin' ? 'roleAdmin' : 'role'}>
              {tCommon(roleLabelKey(role))}
            </Badge>
          )
        },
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
          <span className="whitespace-nowrap text-[length:var(--table-num-font)] text-[var(--table-num-fg)] tabular-nums">
            {formatDate(getValue<string>(), undefined, i18n.language)}
          </span>
        ),
      },
      {
        id: 'actions',
        header: () => t('columns.actions'),
        cell: ({ row }) => (
          <AccountRowActions
            user={row.original}
            isSelf={row.original.id === currentUserId}
            onEdit={onEdit}
            onResetPassword={onResetPassword}
            onToggleStatus={onToggleStatus}
          />
        ),
      },
    ],
    [
      currentUserId,
      t,
      tCommon,
      i18n.language,
      onEdit,
      onResetPassword,
      onToggleStatus,
      onSort,
      order,
      sort,
    ],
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
  )
}

function sortFieldForColumn(columnId: string): UserSortField | null {
  return SORT_FIELDS.includes(columnId as UserSortField)
    ? (columnId as UserSortField)
    : null
}

interface AccountRowActionsProps {
  user: User
  isSelf: boolean
  onEdit: (user: User) => void
  onResetPassword: (user: User) => void
  onToggleStatus: (user: User) => void
}

function AccountRowActions({
  user,
  isSelf,
  onEdit,
  onResetPassword,
  onToggleStatus,
}: AccountRowActionsProps) {
  const { t } = useTranslation('users')
  const editLabel = t('actions.editNamed', { name: user.name })
  const resetLabel = t('actions.resetPasswordNamed', { name: user.name })
  const toggleLabel =
    user.status === 'active'
      ? t('actions.disableNamed', { name: user.name })
      : t('actions.enableNamed', { name: user.name })
  const toggleButton = (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={toggleLabel}
      disabled={isSelf}
      className={cn(
        'hover:text-[var(--color-text-primary)]',
        user.status === 'active'
          ? 'text-[var(--color-danger-700)]'
          : 'text-[var(--color-success-700)]',
      )}
      onClick={() => onToggleStatus(user)}
    >
      <Power aria-hidden="true" strokeWidth={1.8} />
    </Button>
  )

  return (
    <div className="flex items-center justify-start gap-1">
      <RowActionTooltip label={editLabel}>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={editLabel}
          onClick={() => onEdit(user)}
        >
          <Pencil aria-hidden="true" strokeWidth={1.8} />
        </Button>
      </RowActionTooltip>
      <RowActionTooltip label={resetLabel}>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={resetLabel}
          onClick={() => onResetPassword(user)}
        >
          <KeyRound aria-hidden="true" strokeWidth={1.8} />
        </Button>
      </RowActionTooltip>
      {isSelf ? (
        <RowActionTooltip label={t('alerts.cannotSelfDisable')}>
          <span
            tabIndex={0}
            className="inline-flex rounded-[var(--radius-md)] focus-visible:shadow-[var(--color-focus-shadow)] focus-visible:outline-none"
          >
            {toggleButton}
          </span>
        </RowActionTooltip>
      ) : (
        <RowActionTooltip label={toggleLabel}>{toggleButton}</RowActionTooltip>
      )}
    </div>
  )
}
