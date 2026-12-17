import { useEffect, useMemo, useState } from 'react'
import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { EmptyState } from '@/shared/components/empty-state'
import { ErrorState } from '@/shared/components/error-state'
import { PaginationControls } from '@/shared/components/list/PaginationControls'
import { LoadingState } from '@/shared/components/loading-state'
import { Button } from '@/shared/ui/button'
import { useUsers } from '../api/useUsers'
import { CreateUserDialog } from '../components/CreateUserDialog'
import { DeleteUserDialog } from '../components/DeleteUserDialog'
import { EditUserDialog } from '../components/EditUserDialog'
import { ResetPasswordDialog } from '../components/ResetPasswordDialog'
import { UsersTable } from '../components/UsersTable'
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
  const { t } = useTranslation('common')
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
        </div>
        <Button type="button" onClick={() => setCreateOpen(true)}>
          <Plus className="size-4" aria-hidden="true" />
          <span>{t('users.add')}</span>
        </Button>
      </header>

      {isError ? (
        <ErrorState
          title={t('users.errorTitle')}
          message={t('users.errorMessage')}
          retryLabel={t('users.retry')}
          onRetry={() => void refetch()}
        />
      ) : null}

      {isLoading ? <LoadingState label={t('states.loading')} /> : null}

      {!isLoading && !isError && data && data.items.length === 0 ? (
        <EmptyState message={t('users.empty')} />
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
          <PaginationControls
            page={data.page}
            pageCount={pageCount}
            onPageChange={handlePageChange}
            range={{ from, to, total: data.total }}
            labels={{
              label: t('users.pagination.label'),
              previous: t('users.pagination.previous'),
              next: t('users.pagination.next'),
              goToPage: (page) => t('users.pagination.goToPage', { page }),
              range: (values) => t('users.range', values),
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
