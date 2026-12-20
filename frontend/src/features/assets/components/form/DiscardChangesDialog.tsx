import { TriangleAlert, X } from 'lucide-react'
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

interface DiscardChangesDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onDiscard: () => void
}

/**
 * Unsaved-changes confirmation for the asset form (DS-039, DS-040,
 * components.md Dialog). It replaces the native browser prompt with the shared
 * styled modal: a title and body state that the entered values will be lost, a
 * destructive red discard button, and a cancel/keep-editing action plus close.
 * Closing the modal never discards; only the confirm button calls `onDiscard`.
 */
export function DiscardChangesDialog({
  open,
  onOpenChange,
  onDiscard,
}: DiscardChangesDialogProps) {
  const { t } = useTranslation('asset-form')

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-[460px] gap-0 overflow-hidden p-0 sm:max-w-[460px]">
        <div className="flex items-center justify-between gap-2.5 px-[18px] pt-4 pb-2.5">
          <AlertDialogHeader className="gap-0 text-start">
            <AlertDialogTitle className="flex items-center gap-2.5 text-base font-bold">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[var(--color-warning-50)] text-[var(--color-warning-700)]">
                <TriangleAlert className="size-4" aria-hidden="true" />
              </span>
              <span>{t('confirm.discardTitle')}</span>
            </AlertDialogTitle>
          </AlertDialogHeader>
          <AlertDialogCancel
            variant="ghost"
            size="icon-sm"
            className="touch-hit-area size-[34px] border-0 text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)]"
            aria-label={t('confirm.close')}
            title={t('confirm.close')}
          >
            <X className="size-4" aria-hidden="true" />
          </AlertDialogCancel>
        </div>

        <div className="px-[18px] pb-3.5">
          <AlertDialogDescription className="text-[13px] leading-[1.7] text-[var(--color-text-secondary)]">
            {t('confirm.discardBody')}
          </AlertDialogDescription>
        </div>

        <AlertDialogFooter className="mx-0 mt-0 mb-0 justify-end gap-2 rounded-b-[var(--radius-lg)] border-t border-[var(--color-border-default)] bg-[var(--color-surface-subtle)] px-[18px] py-3">
          <AlertDialogCancel className="h-9 border-[var(--color-border-default)] px-3.5 text-[13px]">
            {t('confirm.keepEditing')}
          </AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            onClick={() => {
              onOpenChange(false)
              onDiscard()
            }}
            className="h-9 px-3.5 text-[13px]"
          >
            {t('confirm.discardConfirm')}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
