import { useMemo, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Check, Loader2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { toast } from '@/shared/ui/toast'
import { z } from 'zod'
import { useCategories } from '@/features/categories'
import { formatAssetNumber, formatDate } from '@/shared/i18n/formatters'
import {
  isApiErrorDetail,
  localizeDetailCode,
} from '@/shared/lib/api/error-messages'
import {
  ASSET_STATUS_OPTIONS,
  ASSET_STATUS_VALUES,
} from '@/shared/lib/asset-status'
import { ApiError } from '@/shared/types/api'
import { Alert, AlertDescription } from '@/shared/ui/alert'
import { Button } from '@/shared/ui/button'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select'
import { Textarea } from '@/shared/ui/textarea'
import { useCreateAsset } from '../api/useCreateAsset'
import { useUpdateAsset } from '../api/useUpdateAsset'
import { resolveAssetPhotoUrl } from '../lib/photo-url'
import { AssetLocationPicker } from './AssetLocationPicker'
import { AssetPhotoField } from './AssetPhotoField'
import type { Asset, AssetLocation, AssetStatus } from '../types'

const FORM_FIELDS = [
  'name',
  'categoryId',
  'status',
  'location',
  'photo',
  'notes',
] as const

type AssetFormField = (typeof FORM_FIELDS)[number]

interface AssetFormValues {
  name: string
  categoryId: string
  status: AssetStatus
  location: AssetLocation | null
  photo: File | null
  notes: string
}

/** Reads the field name a class-validator message starts with (`name ...`). */
function fieldFromDetail(detail: string): AssetFormField | null {
  const key = detail.split(/[\s.:[\]]/)[0]

  return (FORM_FIELDS as readonly string[]).includes(key)
    ? (key as AssetFormField)
    : null
}

interface AssetFormProps {
  /** Present when editing; absent when creating a new asset. */
  asset?: Asset
}

/**
 * Create/edit asset form (PRD-013, PRD-014, PRD-017, PRD-020, PRD-021,
 * PRD-023): required name, category, status, location, and photo, an optional
 * notes field, and a read-only number and registration date on edit.
 */
export function AssetForm({ asset }: AssetFormProps) {
  const { t, i18n } = useTranslation('assets')
  const navigate = useNavigate()
  const isEdit = asset !== undefined
  const categoriesQuery = useCategories()
  const createAsset = useCreateAsset()
  const updateAsset = useUpdateAsset()
  const mutation = isEdit ? updateAsset : createAsset
  const [topError, setTopError] = useState<string | null>(null)

  const schema = useMemo(
    () =>
      z.object({
        name: z
          .string()
          .trim()
          .min(1, { message: t('form.errors.required') }),
        categoryId: z.string().min(1, { message: t('form.errors.required') }),
        status: z.enum(ASSET_STATUS_VALUES),
        location: z
          .object({
            lat: z.number().min(-90).max(90),
            lng: z.number().min(-180).max(180),
          })
          .nullable()
          .refine((value) => value !== null, {
            message: t('location.required'),
          }),
        photo: z
          .instanceof(File)
          .nullable()
          .superRefine((file, context) => {
            if (!file && !isEdit) {
              context.addIssue({
                code: z.ZodIssueCode.custom,
                message: t('form.errors.photoRequired'),
              })
            }
          }),
        notes: z.string(),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [i18n.language, isEdit],
  )

  const form = useForm<AssetFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: asset?.name ?? '',
      categoryId: asset?.categoryId ?? '',
      status: asset?.status ?? 'good',
      location: asset?.location ?? null,
      photo: null,
      notes: asset?.notes ?? '',
    },
  })

  const categories = useMemo(
    () => (categoriesQuery.data ?? []).map(({ id, name }) => ({ id, name })),
    [categoriesQuery.data],
  )

  function applyServerError(error: unknown) {
    if (!(error instanceof ApiError)) {
      setTopError(t('form.errors.generic'))
      return
    }

    switch (error.code) {
      case 'PHOTO_REQUIRED':
        form.setError('photo', { message: t('form.errors.photoRequired') })
        return
      case 'INVALID_PHOTO_TYPE':
        form.setError('photo', { message: t('form.errors.photoType') })
        return
      case 'PHOTO_TOO_LARGE':
        form.setError('photo', { message: t('form.errors.photoTooLarge') })
        return
      case 'INVALID_PHOTO_UPLOAD':
        form.setError('photo', { message: t('form.errors.photoType') })
        return
      case 'INVALID_CATEGORY':
        form.setError('categoryId', {
          message: t('form.errors.categoryInvalid'),
        })
        return
      case 'ASSET_NOT_FOUND':
        setTopError(t('form.errors.notFound'))
        return
    }

    if (
      (error.code === 'VALIDATION_ERROR' ||
        error.code === 'VALIDATION_FAILED') &&
      Array.isArray(error.details)
    ) {
      let mapped = false

      for (const detail of error.details) {
        if (isApiErrorDetail(detail)) {
          const key = detail.field.split(/[\s.:[\]]/)[0]

          if ((FORM_FIELDS as readonly string[]).includes(key)) {
            form.setError(key as AssetFormField, {
              message: localizeDetailCode(detail.code, detail.message),
            })
            mapped = true
          }
          continue
        }

        const field = fieldFromDetail(String(detail))

        if (field) {
          form.setError(field, { message: t('form.errors.invalidField') })
          mapped = true
        }
      }

      if (mapped) {
        return
      }
    }

    setTopError(t('form.errors.generic'))
  }

  function onSubmit(values: AssetFormValues) {
    setTopError(null)
    form.clearErrors()

    const payload = {
      name: values.name.trim(),
      categoryId: values.categoryId,
      status: values.status,
      location: values.location as AssetLocation,
      notes: values.notes.trim() ? values.notes.trim() : null,
    }
    const options = {
      onSuccess: () => {
        toast.success(
          isEdit ? t('form.toast.updated') : t('form.toast.created'),
        )
        navigate('/assets')
      },
      onError: applyServerError,
    }

    if (isEdit) {
      updateAsset.mutate(
        {
          id: asset.id,
          ...payload,
          ...(values.photo ? { photo: values.photo } : {}),
        },
        options,
      )
      return
    }

    if (!values.photo) {
      return
    }

    createAsset.mutate({ ...payload, photo: values.photo }, options)
  }

  return (
    <Form {...form}>
      <form
        noValidate
        onSubmit={form.handleSubmit(onSubmit)}
        className="flex flex-col gap-6"
      >
        {isEdit ? (
          <dl className="grid gap-3 rounded-[var(--radius-md)] border bg-[var(--color-surface-muted)] p-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <dt className="text-sm text-muted-foreground">
                {t('form.readOnly.assetNumber')}
              </dt>
              <dd className="font-mono text-sm">
                {formatAssetNumber(asset.assetNumber)}
              </dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-sm text-muted-foreground">
                {t('form.readOnly.registrationDate')}
              </dt>
              <dd className="text-sm">
                {formatDate(asset.createdAt, undefined, i18n.language)}
              </dd>
            </div>
          </dl>
        ) : null}

        {topError ? (
          <Alert variant="error">
            <AlertDescription>{topError}</AlertDescription>
          </Alert>
        ) : null}

        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel required>{t('form.fields.name')}</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  autoComplete="off"
                  placeholder={t('form.fields.namePlaceholder')}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="categoryId"
          render={({ field }) => (
            <FormItem>
              <FormLabel required>{t('form.fields.category')}</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger
                    className="w-full"
                    disabled={categoriesQuery.isLoading || mutation.isPending}
                    aria-label={t('form.fields.category')}
                  >
                    <SelectValue
                      placeholder={t('form.fields.categoryPlaceholder')}
                    />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {categoriesQuery.isError ? (
                <FormDescription>
                  <span className="text-[var(--color-status-out-fg)]">
                    {t('form.errors.categories')}
                  </span>
                  <Button
                    type="button"
                    variant="link"
                    className="h-auto p-0 ps-1"
                    onClick={() => void categoriesQuery.refetch()}
                  >
                    {t('retry')}
                  </Button>
                </FormDescription>
              ) : null}
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="status"
          render={({ field }) => (
            <FormItem>
              <FormLabel required>{t('form.fields.status')}</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger
                    className="w-full"
                    disabled={mutation.isPending}
                    aria-label={t('form.fields.status')}
                  >
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {ASSET_STATUS_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {t(option.labelKey, { ns: 'common' })}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="location"
          render={({ field, fieldState }) => (
            <AssetLocationPicker
              value={field.value}
              onChange={field.onChange}
              excludeId={asset?.id}
              error={fieldState.error?.message}
              disabled={mutation.isPending}
            />
          )}
        />

        <FormField
          control={form.control}
          name="photo"
          render={({ field, fieldState }) => (
            <AssetPhotoField
              value={field.value}
              onChange={field.onChange}
              existingPhotoUrl={
                asset
                  ? resolveAssetPhotoUrl(asset.photoUrl, asset.updatedAt)
                  : undefined
              }
              error={fieldState.error?.message}
              disabled={mutation.isPending}
              required={!isEdit}
            />
          )}
        />

        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('form.fields.notes')}</FormLabel>
              <FormControl>
                <Textarea
                  {...field}
                  rows={3}
                  placeholder={t('form.fields.notesPlaceholder')}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button asChild variant="outline">
            <Link to="/assets">{t('form.cancel')}</Link>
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
            <span>
              {isEdit ? t('form.submit.edit') : t('form.submit.create')}
            </span>
          </Button>
        </div>
      </form>
    </Form>
  )
}
