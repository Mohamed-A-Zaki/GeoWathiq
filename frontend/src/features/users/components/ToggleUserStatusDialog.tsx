import { Loader2, Power, PowerOff, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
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
import { toast } from '@/shared/ui/toast'
import { useUpdateUser } from '../api/useUpdateUser'
import { usersErrorKey, type UsersErrorKey } from '../errorMessages'
import type { User } from '../types'

interface ToggleUserStatusDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: User
}

/**
 * Account enable/disable confirmation dialog (PRD-003, PRD-009, PRD-047,
 * DS-042). It names the account and consequence: disabling blocks sign-in
 * immediately and revokes current sessions with a destructive confirm button,
 * while enabling restores sign-in with a primary confirm button. Both states
 * offer cancel and close; the mutation only runs after confirmation.
 */
export function ToggleUserStatusDialog({
  open,
  onOpenChange,
  user,
}: ToggleUserStatusDialogProps) {
  const { t } = useTranslation('users')
  const { t: tValidation } = useTranslation('validation')
  const updateUser = useUpdateUser()
  const isDisable = user.status === 'active'
  const isPending = updateUser.isPending

  function translateError(key: UsersErrorKey): string {
    if (key === 'USER_NOT_FOUND') {
      return t('errors.notFound')
    }

    if (key === 'GENERIC') {
      return t('errors.generic')
    }

    return tValidation(key)
  }

  function handleOpenChange(next: boolean) {
    // Keep the confirmation visible while the status update is in flight.
    if (!next && isPending) {
      return
    }

    onOpenChange(next)
  }

  function confirm() {
    updateUser.mutate(
      {
        id: user.id,
        status: isDisable ? 'inactive' : 'active',
      },
      {
        onSuccess: () => {
          toast.success(t('toast.updated'))
          onOpenChange(false)
        },
        onError: (error) => {
          const key = usersErrorKey(error)
          if (key) {
            toast.error(translateError(key))
          }
        },
      },
    )
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent className="max-w-[460px] gap-0 overflow-hidden p-0 sm:max-w-[460px]">
        <div className="flex items-center justify-between gap-2.5 px-[18px] pt-4 pb-2.5">
          <AlertDialogHeader className="gap-0 text-start">
            <AlertDialogTitle className="text-base font-bold">
              {isDisable
                ? t('statusConfirm.disableTitle')
                : t('statusConfirm.enableTitle')}
            </AlertDialogTitle>
          </AlertDialogHeader>
          <AlertDialogCancel
            variant="ghost"
            size="icon-sm"
            className="size-[34px] border-0 text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)]"
            aria-label={t('statusConfirm.close')}
            disabled={isPending}
          >
            <X className="size-4" aria-hidden="true" />
          </AlertDialogCancel>
        </div>

        <div className="px-[18px] pb-3.5">
          <AlertDialogDescription className="text-[13px] leading-[1.7] text-[var(--color-text-secondary)]">
            {isDisable
              ? t('statusConfirm.disableBody', { name: user.name })
              : t('statusConfirm.enableBody', { name: user.name })}
          </AlertDialogDescription>
        </div>

        <AlertDialogFooter className="mx-0 mt-0 mb-0 justify-end gap-2 rounded-b-[var(--radius-lg)] border-t border-[var(--color-border-default)] bg-[var(--color-surface-subtle)] px-[18px] py-3">
          <AlertDialogCancel
            disabled={isPending}
            className="h-9 border-[var(--color-border-default)] px-3.5 text-[13px]"
          >
            {t('cancel')}
          </AlertDialogCancel>
          <Button
            type="button"
            variant={isDisable ? 'destructive' : 'default'}
            onClick={confirm}
            disabled={isPending}
            aria-busy={isPending}
            className="h-9 px-3.5 text-[13px]"
          >
            {isPending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : isDisable ? (
              <PowerOff className="size-4" aria-hidden="true" />
            ) : (
              <Power className="size-4" aria-hidden="true" />
            )}
            <span>
              {isDisable
                ? t('statusConfirm.disableConfirm')
                : t('statusConfirm.enableConfirm')}
            </span>
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
