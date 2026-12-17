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
import { useDeleteCategory } from '../api/useDeleteCategory'
import { categoriesErrorKey } from '../errorMessages'
import type { Category } from '../types'

interface DeleteCategoryDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  category: Category
}

/**
 * Destructive confirmation for category deletion. The server refuses with
 * `CATEGORY_IN_USE` when assets still reference the category (PRD-019), so the
 * dialog stays open and shows the refusal inline.
 */
export function DeleteCategoryDialog({
  open,
  onOpenChange,
  category,
}: DeleteCategoryDialogProps) {
  const { t } = useTranslation('categories')
  const deleteCategory = useDeleteCategory()

  const errorKey = categoriesErrorKey(deleteCategory.error)

  function confirm() {
    deleteCategory.mutate(category.id, {
      onSuccess: () => {
        toast.success(t('toast.deleted'))
        onOpenChange(false)
      },
    })
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('delete.title')}</AlertDialogTitle>
          <AlertDialogDescription>
            {t('delete.description', { name: category.name })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {errorKey ? (
          <Alert variant="error">
            <AlertDescription>{t(`errors.${errorKey}`)}</AlertDescription>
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
