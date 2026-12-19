import { useMemo, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  AlertCircle,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  FileText,
  Info,
  Loader2,
  MapPin,
  RefreshCw,
  TriangleAlert,
} from 'lucide-react'
import { useForm, useWatch, type FieldErrors } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { z } from 'zod'
import { useCategories } from '@/features/categories'
import { normalizeLanguage } from '@/shared/i18n'
import { formatAssetNumber, formatDate } from '@/shared/i18n/formatters'
import {
  isApiErrorDetail,
  localizeDetailCode,
  localizeErrorCode,
} from '@/shared/lib/api/error-messages'
import { cn } from '@/shared/lib/cn'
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
import { toast } from '@/shared/ui/toast'
import {
  ASSET_NAME_MAX_LENGTH,
  ASSET_NOTES_MAX_LENGTH,
  countCodePoints,
  getAssetLocationError,
  getAssetNameError,
  getAssetNotesError,
  type PhotoFileValidationErrorCode,
} from '@/shared/validation'
import {
  isAssetForbiddenError,
  isAssetUnauthorizedError,
  useCreateAsset,
  useRemoveAssetPhoto,
  useUpdateAsset,
  useUpdateAssetPhoto,
} from '../../api/asset-mutations'
import type {
  Asset,
  AssetFormField,
  AssetLocation,
  AssetStatus,
  CreateAssetPayload,
  UpdateAssetPayload,
} from '../../types'
import { NearbyWarning, LocationPicker } from '../location'
import { AssetNotAuthorizedView } from './AssetNotAuthorizedView'
import { AssetPhotoField } from './AssetPhotoField'
import { DiscardChangesDialog } from './DiscardChangesDialog'
import {
  assetCodeMessageKey,
  assetDetailField,
  assetFieldForCode,
} from './asset-form-errors'
import './asset-form.css'

const ASSET_STATUS_VALUES = [
  'good',
  'needs_maintenance',
  'out_of_service',
] as const satisfies readonly AssetStatus[]

const STATUS_OPTIONS: readonly {
  value: AssetStatus
  labelKey:
    | 'filters.status.good'
    | 'filters.status.needsMaintenance'
    | 'filters.status.outOfService'
}[] = [
  { value: 'good', labelKey: 'filters.status.good' },
  { value: 'needs_maintenance', labelKey: 'filters.status.needsMaintenance' },
  { value: 'out_of_service', labelKey: 'filters.status.outOfService' },
]

const FIELD_ORDER: readonly AssetFormField[] = [
  'name',
  'categoryId',
  'status',
  'location',
  'photo',
  'notes',
]

const FIELD_SELECTORS: Record<AssetFormField, string> = {
  name: '[data-field="name"] input',
  categoryId: '[data-field="categoryId"] [role="combobox"]',
  status: '[data-field="status"] [role="combobox"]',
  location: '[data-field="location"] input',
  photo: '[data-field="photo"] input[type="file"]',
  notes: '[data-field="notes"] textarea',
}

interface AssetFormValues {
  name: string
  categoryId: string
  status: AssetStatus
  location: AssetLocation | null
  notes: string
}

export interface AssetFormProps {
  mode: 'create' | 'edit'
  /** The loaded asset in edit mode; ignored in create mode. */
  asset?: Asset
}

function focusAssetField(field: AssetFormField): void {
  const element = document.querySelector<HTMLElement>(FIELD_SELECTORS[field])
  element?.focus()
}

/**
 * System Admin asset create/edit form (PRD-013, PRD-014, PRD-017, PRD-020,
 * PRD-021, PRD-023, PRD-038, TASK-016, DS-040). Automatic fields are shown
 * read-only and are never inputs or payload fields; editable fields mirror the
 * shared validation limits; the optional single photo is validated locally
 * before upload; nearby warnings and info cards never block saving.
 */
export function AssetForm({ mode, asset }: AssetFormProps) {
  const editAsset = mode === 'edit' ? asset : undefined
  const isEdit = editAsset !== undefined
  const { t, i18n } = useTranslation('asset-form')
  const { t: tCommon } = useTranslation('common')
  const language = normalizeLanguage(i18n.language)
  const isRtl = language === 'ar'
  const navigate = useNavigate()

  const createAsset = useCreateAsset()
  const updateAsset = useUpdateAsset()
  const updateAssetPhoto = useUpdateAssetPhoto()
  const removeAssetPhoto = useRemoveAssetPhoto()
  const categoriesQuery = useCategories()

  const categories = categoriesQuery.data ?? []

  const [saving, setSaving] = useState(false)
  const [topError, setTopError] = useState<string | null>(null)
  const [forbidden, setForbidden] = useState(false)
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null)
  const [removeExisting, setRemoveExisting] = useState(false)
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [discardOpen, setDiscardOpen] = useState(false)

  const schema = useMemo(
    () =>
      z
        .object({
          name: z.string(),
          categoryId: z.string(),
          status: z.enum(ASSET_STATUS_VALUES),
          location: z.custom<AssetLocation | null>(() => true),
          notes: z.string(),
        })
        .superRefine((values, ctx) => {
          const nameCode = getAssetNameError(values.name)

          if (nameCode) {
            ctx.addIssue({
              code: 'custom',
              path: ['name'],
              message:
                nameCode === 'ASSET_NAME_REQUIRED'
                  ? t('errors.nameRequired')
                  : t('errors.nameLength'),
            })
          }

          if (values.categoryId.trim() === '') {
            ctx.addIssue({
              code: 'custom',
              path: ['categoryId'],
              message: t('errors.categoryRequired'),
            })
          }

          const locationCode = getAssetLocationError(
            values.location
              ? {
                  latitude: values.location.lat,
                  longitude: values.location.lng,
                }
              : undefined,
          )

          if (locationCode) {
            ctx.addIssue({
              code: 'custom',
              path: ['location'],
              message:
                locationCode === 'LOCATION_REQUIRED'
                  ? t('errors.locationRequired')
                  : t('errors.locationOutsideKsa'),
            })
          }

          const notesCode = getAssetNotesError(values.notes)

          if (notesCode) {
            ctx.addIssue({
              code: 'custom',
              path: ['notes'],
              message: t('errors.notesLength'),
            })
          }
        }),
    [t],
  )

  const defaultValues = useMemo<AssetFormValues>(
    () => ({
      name: editAsset?.name ?? '',
      categoryId: editAsset?.categoryId ?? '',
      status: editAsset?.status ?? 'good',
      location: editAsset?.location ?? null,
      notes: editAsset?.notes ?? '',
    }),
    [editAsset],
  )

  const form = useForm<AssetFormValues>({
    resolver: zodResolver(schema),
    mode: 'onBlur',
    defaultValues,
  })

  const nameValue = useWatch({ control: form.control, name: 'name' }) ?? ''
  const notesValue = useWatch({ control: form.control, name: 'notes' }) ?? ''
  const locationValue = useWatch({ control: form.control, name: 'location' })
  const categoryValue = useWatch({ control: form.control, name: 'categoryId' })

  const nameLength = countCodePoints(nameValue.trim())
  const notesLength = countCodePoints(notesValue)
  const nameOverLimit = nameLength > ASSET_NAME_MAX_LENGTH
  const notesOverLimit = notesLength > ASSET_NOTES_MAX_LENGTH

  const existingPhotoUrl = editAsset?.photoUrl ?? undefined
  const photoChanged = selectedPhoto !== null || removeExisting
  const isDirty = form.formState.isDirty || photoChanged

  const messageForCode = (code: string, fallback?: string): string => {
    const key = assetCodeMessageKey(code)

    if (key) {
      return t(key)
    }

    if (fallback !== undefined) {
      const detailMessage = localizeDetailCode(code, fallback)

      if (detailMessage !== fallback) {
        return detailMessage
      }
    }

    return localizeErrorCode(code, fallback)
  }

  function handleSelectPhoto(file: File) {
    setSelectedPhoto(file)
    setRemoveExisting(false)
    setPhotoError(null)
  }

  function handleRemovePhoto() {
    setSelectedPhoto(null)
    setRemoveExisting(Boolean(existingPhotoUrl))
    setPhotoError(null)
  }

  function handleInvalidPhoto(code: PhotoFileValidationErrorCode) {
    const key = assetCodeMessageKey(code)
    setPhotoError(key ? t(key) : t('errors.photoTypeInvalid'))
  }

  function handleMutationError(error: unknown) {
    if (isAssetUnauthorizedError(error)) {
      navigate('/login', { replace: true })
      return
    }

    if (isAssetForbiddenError(error)) {
      setForbidden(true)
      return
    }

    const fieldErrors: Partial<Record<AssetFormField, string>> = {}

    if (error instanceof ApiError && Array.isArray(error.details)) {
      for (const detail of error.details) {
        if (!isApiErrorDetail(detail)) {
          continue
        }

        const field = assetDetailField(detail)

        if (!field || fieldErrors[field]) {
          continue
        }

        fieldErrors[field] = messageForCode(detail.code, detail.message)
      }
    }

    if (error instanceof ApiError) {
      const codeField = assetFieldForCode(error.code)

      if (codeField && !fieldErrors[codeField]) {
        fieldErrors[codeField] = messageForCode(error.code, error.message)
      }
    }

    for (const field of [
      'name',
      'categoryId',
      'status',
      'location',
      'notes',
    ] as const) {
      const message = fieldErrors[field]

      if (message) {
        form.setError(field, { message })
      }
    }

    if (fieldErrors.photo) {
      setPhotoError(fieldErrors.photo)
    }

    const first = FIELD_ORDER.find((field) => fieldErrors[field])

    if (first) {
      focusAssetField(first)
    }

    if (Object.keys(fieldErrors).length === 0) {
      setTopError(
        error instanceof ApiError
          ? messageForCode(error.code, error.message)
          : t('errors.generic'),
      )
    } else {
      setTopError(null)
    }
  }

  async function submit(values: AssetFormValues) {
    const location = values.location

    if (!location) {
      return
    }

    const trimmedName = values.name.trim()
    const notes = values.notes === '' ? null : values.notes

    setTopError(null)
    setForbidden(false)
    setSaving(true)

    try {
      if (isEdit && editAsset) {
        const patch: UpdateAssetPayload = {}

        if (trimmedName !== editAsset.name) {
          patch.name = trimmedName
        }
        if (values.categoryId !== editAsset.categoryId) {
          patch.categoryId = values.categoryId
        }
        if (values.status !== editAsset.status) {
          patch.status = values.status
        }
        if (
          location.lat !== editAsset.location.lat ||
          location.lng !== editAsset.location.lng
        ) {
          patch.location = location
        }
        if (values.notes !== (editAsset.notes ?? '')) {
          patch.notes = notes
        }

        if (Object.keys(patch).length > 0) {
          await updateAsset.mutateAsync({ id: editAsset.id, ...patch })
        }

        if (selectedPhoto) {
          await updateAssetPhoto.mutateAsync({
            id: editAsset.id,
            photo: selectedPhoto,
          })
        } else if (removeExisting && editAsset.photoUrl) {
          await removeAssetPhoto.mutateAsync(editAsset.id)
        }

        toast.success(t('toast.updated'))
      } else {
        const payload: CreateAssetPayload = {
          name: trimmedName,
          categoryId: values.categoryId,
          status: values.status,
          location,
          notes,
          ...(selectedPhoto ? { photo: selectedPhoto } : {}),
        }

        await createAsset.mutateAsync(payload)
        toast.success(t('toast.created'))
      }

      navigate('/assets')
    } catch (error) {
      handleMutationError(error)
    } finally {
      setSaving(false)
    }
  }

  function onInvalid(errors: FieldErrors<AssetFormValues>) {
    const first = FIELD_ORDER.find(
      (field) => field !== 'photo' && errors[field as keyof AssetFormValues],
    )

    if (first) {
      focusAssetField(first)
    }
  }

  function handleCancel() {
    if (saving) {
      return
    }

    if (!isDirty) {
      navigate('/assets')
      return
    }

    setDiscardOpen(true)
  }

  function handleDiscard() {
    setDiscardOpen(false)
    navigate('/assets')
  }

  if (forbidden) {
    return <AssetNotAuthorizedView />
  }

  const BackIcon = isRtl ? ChevronRight : ChevronLeft
  const statusDisabled = saving
  const categoriesUnavailable =
    categoriesQuery.isPending || categoriesQuery.isError

  return (
    <Form {...form}>
      <form
        id="asset-form"
        noValidate
        className="asset-form"
        onSubmit={form.handleSubmit(submit, onInvalid)}
      >
        <header className="asset-form__head">
          <div className="asset-form__heading">
            <button
              type="button"
              className="asset-form__back"
              onClick={handleCancel}
              disabled={saving}
            >
              <BackIcon aria-hidden="true" size={15} />
              <span>{t('back')}</span>
            </button>
            <h1 className="asset-form__title">
              {isEdit ? t('title.edit') : t('title.create')}
            </h1>
            <p className="asset-form__subtitle">{t('subtitle')}</p>
            {editAsset ? (
              <div className="asset-form__meta">
                <span className="asset-form__meta-item">
                  <span className="asset-form__meta-label">
                    {t('fields.assetNumber')}:
                  </span>
                  <span dir="ltr">
                    {formatAssetNumber(editAsset.assetNumber)}
                  </span>
                </span>
                <span className="asset-form__meta-item">
                  <span className="asset-form__meta-label">
                    {t('fields.registrationDate')}:
                  </span>
                  <span>
                    {formatDate(editAsset.createdAt, undefined, language)}
                  </span>
                </span>
              </div>
            ) : null}
          </div>

          <div className="asset-form__actions">
            <Button
              type="button"
              variant="outline"
              onClick={handleCancel}
              disabled={saving}
            >
              {t('actions.cancel')}
            </Button>
            <Button
              type="submit"
              disabled={saving}
              aria-busy={saving || undefined}
            >
              {saving ? (
                <Loader2 className="animate-spin" aria-hidden="true" />
              ) : (
                <Check aria-hidden="true" />
              )}
              <span>{saving ? t('actions.saving') : t('actions.save')}</span>
            </Button>
          </div>
        </header>

        {topError ? (
          <Alert variant="error" className="asset-form__top-error">
            <AlertCircle aria-hidden="true" />
            <AlertDescription>{topError}</AlertDescription>
          </Alert>
        ) : null}

        <div className="asset-form__layout">
          <div className="asset-form__column">
            <section className="asset-form__card">
              <h2 className="asset-form__section-title">
                <FileText aria-hidden="true" />
                <span>{t('sections.basic')}</span>
              </h2>
              <div className="asset-form__grid">
                <div className="asset-form__field">
                  <span className="asset-form__label">
                    {t('fields.assetNumber')}
                  </span>
                  <div
                    className="asset-form__readonly asset-form__readonly--mono"
                    data-testid="asset-number-readonly"
                  >
                    {editAsset ? (
                      <span dir="ltr">
                        {formatAssetNumber(editAsset.assetNumber)}
                      </span>
                    ) : (
                      <span>—</span>
                    )}
                  </div>
                  <p className="asset-form__readonly-hint">
                    {t('fields.assetNumberHint')}
                  </p>
                </div>

                <div className="asset-form__field">
                  <span className="asset-form__label">
                    {t('fields.registrationDate')}
                  </span>
                  <div
                    className="asset-form__readonly"
                    data-testid="registration-date-readonly"
                  >
                    {editAsset ? (
                      <span>
                        {formatDate(editAsset.createdAt, undefined, language)}
                      </span>
                    ) : (
                      <span>{t('fields.registrationDateHint')}</span>
                    )}
                  </div>
                  <p className="asset-form__readonly-hint">
                    {t('fields.registrationDateHint')}
                  </p>
                </div>

                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem
                      data-field="name"
                      className="asset-form__field asset-form__span2"
                    >
                      <FormLabel required>{t('fields.name')}</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          dir="auto"
                          autoComplete="off"
                          disabled={saving}
                          aria-invalid={
                            form.formState.errors.name ? true : undefined
                          }
                        />
                      </FormControl>
                      <div className="asset-form__field-foot">
                        <FormDescription className="asset-form__help">
                          {t('fields.nameHint')}
                        </FormDescription>
                        <span
                          className={cn(
                            'asset-form__counter',
                            nameOverLimit && 'asset-form__counter--over',
                          )}
                          data-testid="name-counter"
                          aria-live="polite"
                        >
                          {t('format.nameCounter', { count: nameLength })}
                        </span>
                      </div>
                      <FormMessage className="asset-form__field-error" />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="categoryId"
                  render={({ field }) => (
                    <FormItem
                      data-field="categoryId"
                      className="asset-form__field"
                    >
                      <FormLabel required>{t('fields.category')}</FormLabel>
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                        disabled={saving || categoriesUnavailable}
                      >
                        <FormControl>
                          <SelectTrigger
                            ref={field.ref}
                            className="w-full"
                            aria-label={t('fields.category')}
                            onBlur={field.onBlur}
                          >
                            <SelectValue
                              placeholder={
                                categoriesQuery.isPending
                                  ? t('fields.categoryLoading')
                                  : t('fields.categoryPlaceholder')
                              }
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
                        <div className="asset-form__categories-error">
                          <p role="alert" className="asset-form__field-error">
                            {t('errors.categoriesLoad')}
                          </p>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => void categoriesQuery.refetch()}
                          >
                            <RefreshCw aria-hidden="true" />
                            {t('actions.retry')}
                          </Button>
                        </div>
                      ) : null}
                      <FormMessage className="asset-form__field-error" />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem data-field="status" className="asset-form__field">
                      <FormLabel required>{t('fields.status')}</FormLabel>
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                        disabled={statusDisabled}
                      >
                        <FormControl>
                          <SelectTrigger
                            ref={field.ref}
                            className="w-full"
                            aria-label={t('fields.status')}
                            onBlur={field.onBlur}
                          >
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {STATUS_OPTIONS.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {tCommon(option.labelKey)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormDescription className="asset-form__help">
                        {t('fields.statusHint')}
                      </FormDescription>
                      <FormMessage className="asset-form__field-error" />
                    </FormItem>
                  )}
                />
              </div>
            </section>

            <section className="asset-form__card">
              <h2 className="asset-form__section-title">
                <MapPin aria-hidden="true" />
                <span>{t('sections.location')}</span>
              </h2>
              <FormField
                control={form.control}
                name="location"
                render={({ field, fieldState }) => (
                  <FormItem data-field="location" className="asset-form__field">
                    <LocationPicker
                      value={field.value}
                      onChange={field.onChange}
                      error={fieldState.error?.message}
                      disabled={saving}
                    />
                  </FormItem>
                )}
              />
            </section>
          </div>

          <div className="asset-form__column">
            <section className="asset-form__card">
              <h2 className="asset-form__section-title">
                <Camera aria-hidden="true" />
                <span>{t('sections.media')}</span>
              </h2>
              <div data-field="photo">
                <AssetPhotoField
                  selectedPhoto={selectedPhoto}
                  removeExisting={removeExisting}
                  existingPhotoUrl={existingPhotoUrl}
                  error={photoError ?? undefined}
                  disabled={saving}
                  onSelect={handleSelectPhoto}
                  onRemove={handleRemovePhoto}
                  onInvalid={handleInvalidPhoto}
                />
              </div>

              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem
                    data-field="notes"
                    className="asset-form__field asset-form__notes"
                  >
                    <FormLabel>{t('fields.notes')}</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        dir="auto"
                        rows={4}
                        disabled={saving}
                        aria-invalid={
                          form.formState.errors.notes ? true : undefined
                        }
                      />
                    </FormControl>
                    <div className="asset-form__field-foot">
                      <FormDescription className="asset-form__help">
                        {t('fields.notesHint')}
                      </FormDescription>
                      <span
                        className={cn(
                          'asset-form__counter',
                          notesOverLimit && 'asset-form__counter--over',
                        )}
                        data-testid="notes-counter"
                        aria-live="polite"
                      >
                        {t('format.notesCounter', { count: notesLength })}
                      </span>
                    </div>
                    <FormMessage className="asset-form__field-error" />
                  </FormItem>
                )}
              />
            </section>

            <section className="asset-form__card">
              <h2 className="asset-form__section-title">
                <TriangleAlert aria-hidden="true" />
                <span>{t('sections.proximity')}</span>
              </h2>
              <NearbyWarning
                location={locationValue}
                categoryId={categoryValue}
                excludeAssetId={editAsset?.id}
              />
            </section>

            {editAsset ? (
              <Alert variant="info" className="asset-form__info">
                <Info aria-hidden="true" />
                <AlertDescription>{t('registrationDateInfo')}</AlertDescription>
              </Alert>
            ) : null}
          </div>
        </div>
      </form>
      <DiscardChangesDialog
        open={discardOpen}
        onOpenChange={setDiscardOpen}
        onDiscard={handleDiscard}
      />
    </Form>
  )
}
