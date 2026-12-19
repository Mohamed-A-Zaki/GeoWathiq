import { useEffect, useMemo, useState } from 'react'
import { Info, Plus, ShieldAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { EmptyState } from '@/shared/components/empty-state'
import { ErrorState } from '@/shared/components/error-state'
import { PaginationControls } from '@/shared/components/list/PaginationControls'
import { LoadingState } from '@/shared/components/loading-state'
import { PageHeader } from '@/shared/components/page-header'
import { Alert, AlertDescription } from '@/shared/ui/alert'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { toast } from '@/shared/ui/toast'
import { useUpdateUser } from '../api/useUpdateUser'
import { useUsers } from '../api/useUsers'
import { AccountsTable } from '../components/AccountsTable'
import { CreateUserDialog } from '../components/CreateUserDialog'
import { EditUserDialog } from '../components/EditUserDialog'
import { ResetPasswordDialog } from '../components/ResetPasswordDialog'
import { usersErrorKey, type UsersErrorKey } from '../errorMessages'
import type {
  User,
  UserListParams,
  UserSortField,
  UserSortOrder,
} from '../types'

const DEFAULT_PAGE = 1
const DEFAULT_PAGE_SIZE = 10
const DEFAULT_SORT: UserSortField = 'created_at'
const DEFAULT_ORDER: UserSortOrder = 'desc'
const SORT_FIELDS: readonly UserSortField[] = ['name', 'created_at']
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
 * System Admin-only accounts screen (PRD-002, PRD-003, PRD-009, PRD-011,
 * PRD-036, PRD-047, DS-040): page header and info alert, card with the
 * prototype accounts table and pagination bar, account creation, profile/
 * role/status editing, enable/disable toggling, and a separate password reset.
 * There is no account deletion control.
 */
export function AccountsPage() {
  const { t } = useTranslation('users')
  const { t: tValidation } = useTranslation('validation')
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
  const { data, isLoading, isError, error, refetch } = useUsers(params)
  const updateUser = useUpdateUser()

  const [createOpen, setCreateOpen] = useState(false)
  const [editUser, setEditUser] = useState<User | null>(null)
  const [resetUser, setResetUser] = useState<User | null>(null)

  const pageCount = data ? Math.max(1, data.meta.totalPages) : 1
  const itemCount = data?.items.length ?? 0
  const from =
    data && itemCount > 0 ? (data.meta.page - 1) * data.meta.pageSize + 1 : 0
  const to = data && itemCount > 0 ? from + itemCount - 1 : 0

  // The server clamps a requested page beyond the last page. Keep the URL in
  // sync with the clamped page from the response so pagination and reloads
  // stay consistent without requesting an empty page.
  useEffect(() => {
    if (!data) {
      return
    }

    const responsePage = data.meta.page
    if (responsePage === page) {
      return
    }

    const next = new URLSearchParams(searchParams)
    if (responsePage <= DEFAULT_PAGE) {
      next.delete('page')
    } else {
      next.set('page', String(responsePage))
    }
    setSearchParams(next, { replace: true })
  }, [data, page, searchParams, setSearchParams])

  const listErrorKey = isError ? usersErrorKey(error) : null
  const isNotAuthorized = listErrorKey === 'NOT_AUTHORIZED'

  function errorText(key: UsersErrorKey): string {
    if (key === 'USER_NOT_FOUND') {
      return t('errors.notFound')
    }

    if (key === 'GENERIC') {
      return t('errors.generic')
    }

    return tValidation(key)
  }

  function handleToggleStatus(user: User) {
    updateUser.mutate(
      {
        id: user.id,
        status: user.status === 'active' ? 'inactive' : 'active',
      },
      {
        onSuccess: () => {
          toast.success(t('toast.updated'))
        },
        onError: (toggleError) => {
          const key = usersErrorKey(toggleError)
          if (key) {
            toast.error(errorText(key))
          }
        },
      },
    )
  }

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
    <div className="flex flex-col">
      <PageHeader
        title={t('title')}
        subtitle={t('subtitle')}
        action={
          <Button type="button" onClick={() => setCreateOpen(true)}>
            <Plus aria-hidden="true" strokeWidth={1.8} />
            <span>{t('add')}</span>
          </Button>
        }
      />

      <Alert variant="info" className="mb-3">
        <Info aria-hidden="true" strokeWidth={1.8} />
        <AlertDescription>
          {t('info.neverLogged')} · {t('info.editNoPassword')}
        </AlertDescription>
      </Alert>

      {isError && isNotAuthorized ? (
        <Alert variant="error">
          <ShieldAlert aria-hidden="true" />
          <AlertDescription>{tValidation('NOT_AUTHORIZED')}</AlertDescription>
        </Alert>
      ) : null}

      {isError && !isNotAuthorized ? (
        <ErrorState
          title={t('errorTitle')}
          message={t('errorMessage')}
          retryLabel={t('retry')}
          onRetry={() => void refetch()}
        />
      ) : null}

      {isLoading ? (
        <LoadingState label={t('states.loading', { ns: 'common' })} />
      ) : null}

      {!isLoading && !isError && data && data.items.length === 0 ? (
        <EmptyState message={t('empty')} />
      ) : null}

      {!isLoading && !isError && data && data.items.length > 0 ? (
        <Card className="gap-0">
          <AccountsTable
            users={data.items}
            sort={sort}
            order={order}
            onSort={handleSort}
            onEdit={setEditUser}
            onResetPassword={setResetUser}
            onToggleStatus={handleToggleStatus}
          />
          <PaginationControls
            variant="bar"
            showNavigationWhenSinglePage
            page={data.meta.page}
            pageCount={pageCount}
            onPageChange={handlePageChange}
            range={{ from, to, total: data.meta.total }}
            labels={{
              label: t('pagination.label'),
              previous: t('pagination.previous'),
              next: t('pagination.next'),
              goToPage: (pageNumber) =>
                t('pagination.goToPage', { page: pageNumber }),
              range: (values) => t('range', values),
            }}
          />
        </Card>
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
    </div>
  )
}
