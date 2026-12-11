import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert'
import { Button } from '@/shared/ui/button'
import { useUsers } from '../api/useUsers'
import { CreateUserDialog } from '../components/CreateUserDialog'
import { DeleteUserDialog } from '../components/DeleteUserDialog'
import { EditUserDialog } from '../components/EditUserDialog'
import { ResetPasswordDialog } from '../components/ResetPasswordDialog'
import { UsersTable, UsersTableSkeleton } from '../components/UsersTable'
import type { User } from '../types'

/**
 * Admin-only account management screen: list, create, edit, reset password,
 * and delete (PRD-002, PRD-011, PRD-012, PRD-032).
 */
export function UsersPage() {
  const { t } = useTranslation('common')
  const { data, isLoading, isError, refetch } = useUsers()

  const [createOpen, setCreateOpen] = useState(false)
  const [editUser, setEditUser] = useState<User | null>(null)
  const [resetUser, setResetUser] = useState<User | null>(null)
  const [deleteUser, setDeleteUser] = useState<User | null>(null)

  const users = data ?? []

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

      {!isLoading && !isError && users.length === 0 ? (
        <div className="rounded-[var(--radius-md)] border border-dashed p-8 text-center text-sm text-muted-foreground">
          {t('users.empty')}
        </div>
      ) : null}

      {!isLoading && !isError && users.length > 0 ? (
        <UsersTable
          users={users}
          onEdit={setEditUser}
          onResetPassword={setResetUser}
          onDelete={setDeleteUser}
        />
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
