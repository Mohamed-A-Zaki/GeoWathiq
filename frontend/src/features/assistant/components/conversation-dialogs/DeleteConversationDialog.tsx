import { useEffect, useRef, type RefObject } from 'react'
import { CircleAlert, Loader2, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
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
import { toast } from '@/shared/ui/toast'
import { useDeleteConversationMutation } from '../../api/assistant.hooks'
import type { AssistantConversationSummary } from '../../types/assistant.types'

export interface DeleteConversationDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  conversation: AssistantConversationSummary | null
  onDeleted?: (conversationId: string) => void
  returnFocusRef?: RefObject<HTMLElement | null>
}

/**
 * Permanent-deletion confirmation for an owned assistant conversation
 * (PRD-053, DS-050). The dialog names the conversation, warns that deletion
 * cannot be undone, focuses Cancel by default, disables both actions while
 * the request is in flight, and reports failures without removing the row.
 */
export function DeleteConversationDialog({
  open,
  onOpenChange,
  conversation,
  onDeleted,
  returnFocusRef,
}: DeleteConversationDialogProps) {
  const { t } = useTranslation('assistant')
  const cancelRef = useRef<HTMLButtonElement>(null)
  const deleteConversation = useDeleteConversationMutation()
  const { reset } = deleteConversation
  const isPending = deleteConversation.isPending
  const hasError = Boolean(deleteConversation.error)

  useEffect(() => {
    if (open) {
      reset()
    }
  }, [open, conversation?.id, reset])

  function handleOpenChange(next: boolean) {
    if (!next && isPending) {
      return
    }

    onOpenChange(next)
  }

  function confirm() {
    if (!conversation || isPending) {
      return
    }

    deleteConversation.mutate(
      { conversationId: conversation.id },
      {
        onSuccess: () => {
          toast.success(t('deleteDialog.successToast'))
          onDeleted?.(conversation.id)
          onOpenChange(false)
        },
        onError: () => {
          toast.error(t('deleteDialog.errorToast'))
        },
      },
    )
  }

  return (
    <AlertDialog
      open={open && conversation !== null}
      onOpenChange={handleOpenChange}
    >
      {conversation ? (
        <AlertDialogContent
          className="gap-0 overflow-hidden p-0"
          onOpenAutoFocus={(event) => {
            event.preventDefault()
            cancelRef.current?.focus()
          }}
          onCloseAutoFocus={(event) => {
            if (returnFocusRef?.current) {
              event.preventDefault()
              returnFocusRef.current.focus()
            }
          }}
        >
          <div className="px-[18px] pt-4 pb-2.5">
            <AlertDialogHeader className="gap-1.5 text-start">
              <AlertDialogTitle>{t('deleteDialog.title')}</AlertDialogTitle>
              <AlertDialogDescription>
                {t('deleteDialog.description', {
                  title: conversation.title,
                })}
              </AlertDialogDescription>
            </AlertDialogHeader>
          </div>
          {hasError ? (
            <div className="px-[18px] pb-3.5">
              <Alert
                variant="error"
                className="rounded-[var(--radius-md)] px-3 py-2.5 text-[12.5px]"
              >
                <CircleAlert aria-hidden="true" />
                <AlertDescription>{t('deleteDialog.error')}</AlertDescription>
              </Alert>
            </div>
          ) : null}
          <AlertDialogFooter className="mx-0 mt-0 mb-0 justify-end gap-2 rounded-b-[var(--radius-lg)] border-t border-[var(--color-border-default)] bg-[var(--color-surface-subtle)] px-[18px] py-3">
            <AlertDialogCancel
              ref={cancelRef}
              disabled={isPending}
              className="h-9 border-[var(--color-border-default)] px-3.5 text-[13px]"
            >
              {t('deleteDialog.cancel')}
            </AlertDialogCancel>
            <Button
              type="button"
              variant="destructive"
              onClick={confirm}
              disabled={isPending}
              aria-busy={isPending}
              className="h-9 px-3.5 text-[13px]"
            >
              {isPending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Trash2 className="size-4" aria-hidden="true" />
              )}
              <span>{t('deleteDialog.confirm')}</span>
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      ) : null}
    </AlertDialog>
  )
}
