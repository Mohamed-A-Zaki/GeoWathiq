import { useMemo } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Check, Loader2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from '@/shared/ui/toast'
import { z } from 'zod'
import { Alert, AlertDescription } from '@/shared/ui/alert'
import { Button } from '@/shared/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/shared/ui/form'
import { Input } from '@/shared/ui/input'
import { Textarea } from '@/shared/ui/textarea'
import { useCreateCategory } from '../api/useCreateCategory'
import { useUpdateCategory } from '../api/useUpdateCategory'
import { categoriesErrorKey } from '../errorMessages'
import type { Category } from '../types'

interface CategoryDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** When present, the dialog edits this category; otherwise it creates one. */
  category?: Category
}

interface CategoryFormValues {
  name: string
  description: string
}

/** Admin-only create/edit dialog for an asset category (PRD-015, PRD-016). */
export function CategoryDialog({
  open,
  onOpenChange,
  category,
}: CategoryDialogProps) {
  const { t, i18n } = useTranslation('categories')
  const createCategory = useCreateCategory()
  const updateCategory = useUpdateCategory()

  const isEdit = category !== undefined
  const mutation = isEdit ? updateCategory : createCategory

  const schema = useMemo(
    () =>
      z.object({
        name: z
          .string()
          .trim()
          .min(1, { message: t('validation.nameRequired') }),
        description: z.string(),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [i18n.language],
  )

  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: category?.name ?? '',
      description: category?.description ?? '',
    },
  })

  const errorKey = categoriesErrorKey(mutation.error)
  const topError = errorKey && errorKey !== 'duplicateName' ? errorKey : null

  function onSubmit(values: CategoryFormValues) {
    const payload = {
      name: values.name.trim(),
      description: values.description.trim(),
    }

    const onSuccess = () => {
      toast.success(isEdit ? t('toast.updated') : t('toast.created'))
      onOpenChange(false)
    }

    const onError = (error: unknown) => {
      if (categoriesErrorKey(error) === 'duplicateName') {
        form.setError('name', {
          message: t('errors.duplicateName'),
        })
      }
    }

    if (category) {
      updateCategory.mutate(
        { id: category.id, ...payload },
        { onSuccess, onError },
      )
    } else {
      createCategory.mutate(payload, { onSuccess, onError })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isEdit ? t('edit.title') : t('create.title')}
          </DialogTitle>
          <DialogDescription>
            {isEdit ? t('edit.description') : t('create.description')}
          </DialogDescription>
        </DialogHeader>
        {topError ? (
          <Alert variant="error">
            <AlertDescription>{t(`errors.${topError}`)}</AlertDescription>
          </Alert>
        ) : null}
        <Form {...form}>
          <form
            noValidate
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex flex-col gap-4"
          >
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>{t('fields.name')}</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      autoComplete="off"
                      placeholder={t('fields.namePlaceholder')}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('fields.description')}</FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      rows={3}
                      placeholder={t('fields.descriptionPlaceholder')}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={mutation.isPending}
              >
                {t('cancel')}
              </Button>
              <Button
                type="submit"
                disabled={mutation.isPending}
                aria-busy={mutation.isPending}
              >
                {mutation.isPending ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Check className="size-4" aria-hidden="true" />
                )}
                <span>{isEdit ? t('edit.submit') : t('create.submit')}</span>
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
