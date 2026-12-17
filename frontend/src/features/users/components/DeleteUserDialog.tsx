import { Loader2, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from '@/shared/ui/toast'
import { Alert, AlertDescription } from '@/shared/ui/alert'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/ui/alert-dialog'
import { Button } from '@/shared/ui/button'
import { useDeleteUser } from '../api/useDeleteUser'
import { usersErrorKey } from '../errorMessages'
import type { User } from '../types'

interface DeleteUserDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: User
}

/**
 * Destructive confirmation for account deletion. The server blocks removing
 * the last admin or a user who created assets (PRD-009, PRD-032).
 */
export function DeleteUserDialog({
  open,
  onOpenChange,
  user,
}: DeleteUserDialogProps) {
  const { t } = useTranslation('common')
  const deleteUser = useDeleteUser()

  const errorKey = usersErrorKey(deleteUser.error)

  function confirm() {
    deleteUser.mutate(user.id, {
      onSuccess: () => {
        toast.success(t('users.toast.deleted'))
        onOpenChange(false)
      },
    })
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('users.delete.title')}</AlertDialogTitle>
          <AlertDialogDescription>
            {t('users.delete.description', { name: user.name })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {errorKey ? (
          <Alert variant="error">
            <AlertDescription>{t(`users.errors.${errorKey}`)}</AlertDescription>
          </Alert>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleteUser.isPending}>
            {t('users.cancel')}
          </AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            onClick={confirm}
            disabled={deleteUser.isPending}
            aria-busy={deleteUser.isPending}
          >
            {deleteUser.isPending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Trash2 className="size-4" aria-hidden="true" />
            )}
            <span>{t('users.delete.confirm')}</span>
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
