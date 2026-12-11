import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert'
import { Button } from '@/shared/ui/button'
import { useCategories } from '../api/useCategories'
import {
  CategoriesTable,
  CategoriesTableSkeleton,
} from '../components/CategoriesTable'
import { CategoryDialog } from '../components/CategoryDialog'
import { DeleteCategoryDialog } from '../components/DeleteCategoryDialog'
import type { Category } from '../types'

/**
 * Admin-only category management screen: list, create, rename, describe, and
 * delete, with the in-use refusal shown (PRD-015, PRD-016, PRD-019).
 */
export function CategoriesPage() {
  const { t } = useTranslation('categories')
  const { data, isLoading, isError, refetch } = useCategories()

  const [createOpen, setCreateOpen] = useState(false)
  const [editCategory, setEditCategory] = useState<Category | null>(null)
  const [deleteCategory, setDeleteCategory] = useState<Category | null>(null)

  const categories = data ?? []

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">{t('title')}</h1>
          <p className="text-muted-foreground">{t('subtitle')}</p>
        </div>
        <Button type="button" onClick={() => setCreateOpen(true)}>
          <Plus className="size-4" aria-hidden="true" />
          <span>{t('add')}</span>
        </Button>
      </header>

      {isError ? (
        <Alert variant="error">
          <AlertTitle>{t('errorTitle')}</AlertTitle>
          <AlertDescription>
            <span>{t('errorMessage')}</span>
            <Button
              type="button"
              variant="link"
              className="h-auto p-0"
              onClick={() => void refetch()}
            >
              {t('retry')}
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      {isLoading ? <CategoriesTableSkeleton /> : null}

      {!isLoading && !isError && categories.length === 0 ? (
        <div className="rounded-[var(--radius-md)] border border-dashed p-8 text-center text-sm text-muted-foreground">
          {t('empty')}
        </div>
      ) : null}

      {!isLoading && !isError && categories.length > 0 ? (
        <CategoriesTable
          categories={categories}
          onEdit={setEditCategory}
          onDelete={setDeleteCategory}
        />
      ) : null}

      {createOpen ? <CategoryDialog open onOpenChange={setCreateOpen} /> : null}

      {editCategory ? (
        <CategoryDialog
          key={editCategory.id}
          open
          category={editCategory}
          onOpenChange={(open) => {
            if (!open) {
              setEditCategory(null)
            }
          }}
        />
      ) : null}

      {deleteCategory ? (
        <DeleteCategoryDialog
          key={deleteCategory.id}
          open
          category={deleteCategory}
          onOpenChange={(open) => {
            if (!open) {
              setDeleteCategory(null)
            }
          }}
        />
      ) : null}
    </div>
  )
}
