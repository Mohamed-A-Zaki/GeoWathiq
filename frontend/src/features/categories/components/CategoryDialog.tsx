import { useMemo } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Check, Loader2 } from 'lucide-react'
import { useForm, type FieldErrors } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from '@/shared/ui/toast'
import { z } from 'zod'
import {
  isApiErrorDetail,
  localizeDetailCode,
} from '@/shared/lib/api/error-messages'
import { cn } from '@/shared/lib/cn'
import { ApiError } from '@/shared/types/api'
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
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/shared/ui/form'
import { Input } from '@/shared/ui/input'
import { Textarea } from '@/shared/ui/textarea'
import {
  CATEGORY_DESCRIPTION_MAX_LENGTH,
  CATEGORY_NAME_AR_MAX_LENGTH,
  CATEGORY_NAME_EN_MAX_LENGTH,
  countCodePoints,
  getCategoryDescriptionError,
  getCategoryNameArError,
  getCategoryNameEnError,
} from '@/shared/validation'
import { useCreateCategory } from '../api/useCreateCategory'
import { useUpdateCategory } from '../api/useUpdateCategory'
import {
  categoriesErrorKey,
  categoryDuplicateField,
  type CategoriesErrorKey,
} from '../errorMessages'
import type { Category } from '../types'

interface CategoryDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** When present, the dialog edits this category; otherwise it creates one. */
  category?: Category
}

interface CategoryFormValues {
  nameAr: string
  nameEn: string
  description: string
}

const FIELD_ORDER: readonly (keyof CategoryFormValues)[] = [
  'nameAr',
  'nameEn',
  'description',
]

function isCategoryField(field: string): field is keyof CategoryFormValues {
  return FIELD_ORDER.includes(field as keyof CategoryFormValues)
}

function counterClassName(overLimit: boolean): string {
  return cn(
    'shrink-0 text-[11px] leading-[1.5] text-[var(--color-text-muted)] tabular-nums',
    overLimit && 'font-semibold text-[var(--color-danger-700)]',
  )
}

/**
 * System Admin create/edit dialog for a bilingual asset category (PRD-015,
 * PRD-016, DS-035, DS-040). Both names are required, the description is
 * optional, each field shows its help text and live character counter, and
 * names are never translated or overwritten from the other language. Inputs
 * follow the page direction with no forced `dir` attribute.
 */
export function CategoryDialog({
  open,
  onOpenChange,
  category,
}: CategoryDialogProps) {
  const { t } = useTranslation('categories')
  const { t: tValidation } = useTranslation('validation')
  const createCategory = useCreateCategory()
  const updateCategory = useUpdateCategory()

  const isEdit = category !== undefined
  const mutation = isEdit ? updateCategory : createCategory

  const schema = useMemo(
    () =>
      z.object({
        nameAr: z.string().superRefine((value, ctx) => {
          const code = getCategoryNameArError(value)

          if (code) {
            ctx.addIssue({ code: 'custom', message: tValidation(code) })
          }
        }),
        nameEn: z.string().superRefine((value, ctx) => {
          const code = getCategoryNameEnError(value)

          if (code) {
            ctx.addIssue({ code: 'custom', message: tValidation(code) })
          }
        }),
        description: z.string().superRefine((value, ctx) => {
          const code = getCategoryDescriptionError(value)

          if (code) {
            ctx.addIssue({ code: 'custom', message: tValidation(code) })
          }
        }),
      }),
    [tValidation],
  )

  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      nameAr: category?.nameAr ?? '',
      nameEn: category?.nameEn ?? '',
      description: category?.description ?? '',
    },
  })

  function errorText(key: CategoriesErrorKey): string {
    switch (key) {
      case 'CATEGORY_NAME_AR_TAKEN':
        return t('errors.nameArTaken')
      case 'CATEGORY_NAME_EN_TAKEN':
        return t('errors.nameEnTaken')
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

  /**
   * Splits a failed request into field errors and one top-level error. The
   * per-language duplicate codes win over generic validation details, and
   * field details are localized with the exact validation key when one
   * exists (TASK-008 error contract).
   */
  function serverErrorState(error: unknown): {
    topError: CategoriesErrorKey | null
    fieldErrors: Partial<Record<keyof CategoryFormValues, string>>
  } {
    const fieldErrors: Partial<Record<keyof CategoryFormValues, string>> = {}
    const duplicate = categoryDuplicateField(error)

    if (duplicate) {
      fieldErrors[duplicate] =
        duplicate === 'nameAr'
          ? t('errors.nameArTaken')
          : t('errors.nameEnTaken')
      return { topError: null, fieldErrors }
    }

    if (error instanceof ApiError && Array.isArray(error.details)) {
      for (const detail of error.details) {
        if (!isApiErrorDetail(detail)) {
          continue
        }

        const field = detail.field.split(/[\s.:[\]]/)[0]

        if (!isCategoryField(field)) {
          continue
        }

        fieldErrors[field] = tValidation(detail.code, {
          defaultValue: localizeDetailCode(detail.code, detail.message),
        })
      }
    }

    if (Object.keys(fieldErrors).length > 0) {
      return { topError: null, fieldErrors }
    }

    return { topError: categoriesErrorKey(error), fieldErrors }
  }

  const serverError = serverErrorState(mutation.error)

  function onInvalid(errors: FieldErrors<CategoryFormValues>) {
    const first = FIELD_ORDER.find((field) => errors[field])

    if (first) {
      form.setFocus(first)
    }
  }

  function onSubmit(values: CategoryFormValues) {
    const description = values.description.trim()
    const payload = {
      nameAr: values.nameAr.trim(),
      nameEn: values.nameEn.trim(),
      description: description === '' ? null : description,
    }

    const onSuccess = () => {
      if (!isEdit) {
        form.reset({ nameAr: '', nameEn: '', description: '' })
      }
      toast.success(isEdit ? t('toast.updated') : t('toast.created'))
      onOpenChange(false)
    }

    const onError = (error: unknown) => {
      const { fieldErrors } = serverErrorState(error)

      for (const field of FIELD_ORDER) {
        const message = fieldErrors[field]

        if (message) {
          form.setError(field, { message })
        }
      }

      const first = FIELD_ORDER.find((field) => fieldErrors[field])
      if (first) {
        form.setFocus(first)
      }
    }

    if (category) {
      updateCategory.mutate(
        { id: category.id, ...payload },
        { onSuccess, onError },
      )
      return
    }

    createCategory.mutate(payload, { onSuccess, onError })
  }

  function handleOpenChange(next: boolean) {
    // Keep the entered values while the request is in flight.
    if (!next && mutation.isPending) {
      return
    }

    onOpenChange(next)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isEdit ? t('edit.title') : t('create.title')}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {isEdit ? t('edit.description') : t('create.description')}
          </DialogDescription>
        </DialogHeader>
        {serverError.topError ? (
          <Alert variant="error">
            <AlertDescription>
              {errorText(serverError.topError)}
            </AlertDescription>
          </Alert>
        ) : null}
        <Form {...form}>
          <form
            noValidate
            onSubmit={form.handleSubmit(onSubmit, onInvalid)}
            className="flex flex-col gap-3.5"
          >
            <FormField
              control={form.control}
              name="nameAr"
              render={({ field }) => {
                const length = countCodePoints(field.value)

                return (
                  <FormItem className="mb-0">
                    <FormLabel required>{t('fields.nameAr')}</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        lang="ar"
                        autoComplete="off"
                        spellCheck={false}
                        disabled={mutation.isPending}
                        placeholder={t('fields.nameArPlaceholder')}
                      />
                    </FormControl>
                    <div className="flex items-start justify-between gap-2.5">
                      <FormDescription>
                        {t('fields.nameArHint')}
                      </FormDescription>
                      <span
                        className={counterClassName(
                          length > CATEGORY_NAME_AR_MAX_LENGTH,
                        )}
                        data-testid="name-ar-counter"
                        aria-live="polite"
                      >
                        {t('format.nameCounter', { count: length })}
                      </span>
                    </div>
                    <FormMessage />
                  </FormItem>
                )
              }}
            />
            <FormField
              control={form.control}
              name="nameEn"
              render={({ field }) => {
                const length = countCodePoints(field.value)

                return (
                  <FormItem className="mb-0">
                    <FormLabel required>{t('fields.nameEn')}</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        lang="en"
                        autoComplete="off"
                        spellCheck={false}
                        disabled={mutation.isPending}
                        placeholder={t('fields.nameEnPlaceholder')}
                      />
                    </FormControl>
                    <div className="flex items-start justify-between gap-2.5">
                      <FormDescription>
                        {t('fields.nameEnHint')}
                      </FormDescription>
                      <span
                        className={counterClassName(
                          length > CATEGORY_NAME_EN_MAX_LENGTH,
                        )}
                        data-testid="name-en-counter"
                        aria-live="polite"
                      >
                        {t('format.nameCounter', { count: length })}
                      </span>
                    </div>
                    <FormMessage />
                  </FormItem>
                )
              }}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => {
                const length = countCodePoints(field.value)

                return (
                  <FormItem className="mb-0">
                    <FormLabel>{t('fields.description')}</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        rows={3}
                        disabled={mutation.isPending}
                        placeholder={t('fields.descriptionPlaceholder')}
                      />
                    </FormControl>
                    <div className="flex items-start justify-between gap-2.5">
                      <FormDescription>
                        {t('fields.descriptionHint')}
                      </FormDescription>
                      <span
                        className={counterClassName(
                          length > CATEGORY_DESCRIPTION_MAX_LENGTH,
                        )}
                        data-testid="description-counter"
                        aria-live="polite"
                      >
                        {t('format.descriptionCounter', { count: length })}
                      </span>
                    </div>
                    <FormMessage />
                  </FormItem>
                )
              }}
            />
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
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
