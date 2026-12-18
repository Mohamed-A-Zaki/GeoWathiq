import { Loader2, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { getCurrentLanguage } from '@/shared/i18n'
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
 * Destructive confirmation for category deletion (PRD-019, DS-027). The copy
 * explains that any asset, including a soft-deleted one, blocks deletion and
 * that no force delete exists. The server's `CATEGORY_IN_USE` refusal is shown
 * inline while the category stays listed.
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

  function errorText(key: CategoriesErrorKey): string {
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
    if (!next && deleteCategory.isPending) {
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
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('delete.title')}</AlertDialogTitle>
          <AlertDialogDescription>
            {t('delete.description', { name: displayName })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {errorKey ? (
          <Alert variant="error">
            <AlertDescription>{errorText(errorKey)}</AlertDescription>
          </Alert>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleteCategory.isPending}>
            {t('cancel')}
          </AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            onClick={confirm}
            disabled={deleteCategory.isPending}
            aria-busy={deleteCategory.isPending}
          >
            {deleteCategory.isPending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Trash2 className="size-4" aria-hidden="true" />
            )}
            <span>{t('delete.confirm')}</span>
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
