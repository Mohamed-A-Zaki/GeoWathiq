import { useEffect, useMemo, useState } from 'react'
import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { ListPagination } from '@/shared/components/list-pagination'
import { formatNumber } from '@/shared/i18n/formatters'
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert'
import { Button } from '@/shared/ui/button'
import { useUsers } from '../api/useUsers'
import { CreateUserDialog } from '../components/CreateUserDialog'
import { DeleteUserDialog } from '../components/DeleteUserDialog'
import { EditUserDialog } from '../components/EditUserDialog'
import { ResetPasswordDialog } from '../components/ResetPasswordDialog'
import { UsersTable, UsersTableSkeleton } from '../components/UsersTable'
import type {
  User,
  UserListParams,
  UserSortField,
  UserSortOrder,
} from '../types'

const DEFAULT_PAGE = 1
const DEFAULT_PAGE_SIZE = 10
const DEFAULT_SORT: UserSortField = 'createdAt'
const DEFAULT_ORDER: UserSortOrder = 'desc'
const SORT_FIELDS: readonly UserSortField[] = ['name', 'createdAt']
const SORT_ORDERS: readonly UserSortOrder[] = ['asc', 'desc']

function parsePositiveInteger(value: string | null): number | null {
  if (!value) {
    return null
  }

  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null
}

function parseSort(value: string | null): UserSortField {
  return SORT_FIELDS.includes(value as UserSortField)
    ? (value as UserSortField)
    : DEFAULT_SORT
}

function parseOrder(value: string | null): UserSortOrder {
  return SORT_ORDERS.includes(value as UserSortOrder)
    ? (value as UserSortOrder)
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
 * Admin-only account management screen: list, create, edit, reset password,
 * and delete (PRD-002, PRD-011, PRD-012, PRD-032, PRD-036).
 */
export function UsersPage() {
  const { t, i18n } = useTranslation('common')
  const [searchParams, setSearchParams] = useSearchParams()
  const page = parsePositiveInteger(searchParams.get('page')) ?? DEFAULT_PAGE
  const sort = parseSort(searchParams.get('sort'))
  const order = parseOrder(searchParams.get('order'))
  const params = useMemo<UserListParams>(
    () => ({
      page,
      pageSize: DEFAULT_PAGE_SIZE,
      sort,
      order,
    }),
    [order, page, sort],
  )
  const { data, isLoading, isError, refetch } = useUsers(params)

  const [createOpen, setCreateOpen] = useState(false)
  const [editUser, setEditUser] = useState<User | null>(null)
  const [resetUser, setResetUser] = useState<User | null>(null)
  const [deleteUser, setDeleteUser] = useState<User | null>(null)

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
  // page so the list never shows an empty page for existing accounts.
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

  function handleSort(field: UserSortField) {
    const nextOrder: UserSortOrder =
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
          <h1 className="text-2xl font-semibold">{t('users.title')}</h1>
          <p className="text-muted-foreground">{t('users.subtitle')}</p>
          {data && data.total > 0 && data.items.length > 0 ? (
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {t('users.range', {
                from: formatNumber(from, undefined, i18n.language),
                to: formatNumber(to, undefined, i18n.language),
                total: formatNumber(data.total, undefined, i18n.language),
              })}
            </p>
          ) : null}
        </div>
        <Button type="button" onClick={() => setCreateOpen(true)}>
          <Plus className="size-4" aria-hidden="true" />
          <span>{t('users.add')}</span>
        </Button>
      </header>

      {isError ? (
        <Alert variant="error">
          <AlertTitle>{t('users.errorTitle')}</AlertTitle>
          <AlertDescription>
            <span>{t('users.errorMessage')}</span>
            <Button
              type="button"
              variant="link"
              className="h-auto p-0"
              onClick={() => void refetch()}
            >
              {t('users.retry')}
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      {isLoading ? <UsersTableSkeleton /> : null}

      {!isLoading && !isError && data && data.items.length === 0 ? (
        <div className="rounded-[var(--radius-md)] border border-dashed p-8 text-center text-sm text-muted-foreground">
          {t('users.empty')}
        </div>
      ) : null}

      {!isLoading && !isError && data && data.items.length > 0 ? (
        <div className="flex flex-col gap-4">
          <UsersTable
            users={data.items}
            sort={sort}
            order={order}
            onSort={handleSort}
            onEdit={setEditUser}
            onResetPassword={setResetUser}
            onDelete={setDeleteUser}
          />
          <ListPagination
            page={data.page}
            pageCount={pageCount}
            onPageChange={handlePageChange}
            labels={{
              label: t('users.pagination.label'),
              previous: t('users.pagination.previous'),
              next: t('users.pagination.next'),
              goToPage: (page) => t('users.pagination.goToPage', { page }),
            }}
          />
        </div>
      ) : null}

      {createOpen ? (
        <CreateUserDialog open onOpenChange={setCreateOpen} />
      ) : null}

      {editUser ? (
        <EditUserDialog
          key={editUser.id}
          open
          user={editUser}
          onOpenChange={(open) => {
            if (!open) {
              setEditUser(null)
            }
          }}
        />
      ) : null}

      {resetUser ? (
        <ResetPasswordDialog
          key={resetUser.id}
          open
          user={resetUser}
          onOpenChange={(open) => {
            if (!open) {
              setResetUser(null)
            }
          }}
        />
      ) : null}

      {deleteUser ? (
        <DeleteUserDialog
          key={deleteUser.id}
          open
          user={deleteUser}
          onOpenChange={(open) => {
            if (!open) {
              setDeleteUser(null)
            }
          }}
        />
      ) : null}
    </div>
  )
}
