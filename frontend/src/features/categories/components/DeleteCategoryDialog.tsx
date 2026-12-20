import { CircleAlert, Loader2, Trash2, TriangleAlert, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { getCurrentLanguage } from '@/shared/i18n'
import { cn } from '@/shared/lib/cn'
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
import { useDeleteCategory } from '../api/useDeleteCategory'
import { categoriesErrorKey, type CategoriesErrorKey } from '../errorMessages'
import type { Category } from '../types'

interface DeleteCategoryDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  category: Category
}

/**
 * Category deletion dialog (PRD-019, DS-027, DS-040). The in-use asset count
 * on the category switches the dialog to the prototype's blocked warning state
 * with the count and only a cancel action; an unused category shows the danger
 * confirmation with the item name and consequences, and a server 409 refusal
 * after opening still falls back to the blocked warning state.
 */
export function DeleteCategoryDialog({
  open,
  onOpenChange,
  category,
}: DeleteCategoryDialogProps) {
  const { t } = useTranslation('categories')
  const { t: tValidation } = useTranslation('validation')
  const deleteCategory = useDeleteCategory()
  const displayName =
    getCurrentLanguage() === 'ar' ? category.nameAr : category.nameEn

  const errorKey = categoriesErrorKey(deleteCategory.error)
  const preBlocked = category.assetCount > 0
  const blocked = preBlocked || errorKey === 'CATEGORY_IN_USE'
  const isPending = deleteCategory.isPending

  function translateError(key: CategoriesErrorKey): string {
    switch (key) {
      case 'CATEGORY_IN_USE':
        return t('errors.inUse')
      case 'CATEGORY_NOT_FOUND':
        return t('errors.notFound')
      case 'GENERIC':
        return t('errors.generic')
      default:
        return tValidation(key)
    }
  }

  function handleOpenChange(next: boolean) {
    // Keep the confirmation and its refusal visible while deleting.
    if (!next && isPending) {
      return
    }

    onOpenChange(next)
  }

  function confirm() {
    deleteCategory.mutate(category.id, {
      onSuccess: () => {
        toast.success(t('toast.deleted'))
        onOpenChange(false)
      },
    })
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent className="gap-0 overflow-hidden p-0">
        <div className="flex items-center justify-between gap-2.5 px-[18px] pt-4 pb-2.5">
          <AlertDialogHeader className="gap-0 text-start">
            <AlertDialogTitle className="text-base font-bold">
              {t('delete.title')}
            </AlertDialogTitle>
          </AlertDialogHeader>
          <AlertDialogCancel
            variant="ghost"
            size="icon-sm"
            className="touch-hit-area size-[34px] border-0 text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)]"
            aria-label={t('close')}
            title={t('close')}
            disabled={isPending}
          >
            <X className="size-4" aria-hidden="true" />
          </AlertDialogCancel>
        </div>

        <div className="px-[18px] pb-3.5">
          {blocked ? (
            <Alert
              variant="warning"
              className="items-start gap-2.5 rounded-[var(--radius-md)] px-3 py-2.5 text-[12.5px] leading-[1.6]"
            >
              <TriangleAlert className="size-4" aria-hidden="true" />
              <div>
                <strong>{displayName}</strong>
                <div className="mt-1">
                  {preBlocked
                    ? t('delete.blocked', { count: category.assetCount })
                    : t('errors.inUse')}
                </div>
              </div>
            </Alert>
          ) : (
            <>
              <AlertDialogDescription className="text-[13px] leading-[1.7] text-[var(--color-text-secondary)]">
                {t('delete.description', { name: displayName })}
              </AlertDialogDescription>
              {errorKey ? (
                <Alert
                  variant="error"
                  className="mt-3 rounded-[var(--radius-md)] px-3 py-2.5 text-[12.5px]"
                >
                  <CircleAlert className="size-4" aria-hidden="true" />
                  <AlertDescription>
                    {translateError(errorKey)}
                  </AlertDescription>
                </Alert>
              ) : null}
            </>
          )}
        </div>

        <AlertDialogFooter className="mx-0 mt-0 mb-0 justify-end gap-2 rounded-b-[var(--radius-lg)] border-t border-[var(--color-border-default)] bg-[var(--color-surface-subtle)] px-[18px] py-3">
          <AlertDialogCancel
            disabled={isPending}
            className={cn(
              'h-9 border-[var(--color-border-default)] px-3.5 text-[13px]',
              blocked && 'self-end sm:self-auto',
            )}
          >
            {t('cancel')}
          </AlertDialogCancel>
          {blocked ? null : (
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
              <span>{t('delete.confirm')}</span>
            </Button>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
