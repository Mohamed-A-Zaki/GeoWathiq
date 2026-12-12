import { ImagePlus, X } from 'lucide-react'
import { useEffect, useId, useMemo, useState } from 'react'
import type { ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'

/** The only photo types the API accepts (ARCH-038). */
const ACCEPTED_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const

/** The largest asset photo accepted, matching the API limit (ARCH-038). */
const MAX_PHOTO_BYTES = 5 * 1024 * 1024

const ACCEPT_ATTRIBUTE = ACCEPTED_PHOTO_TYPES.join(',')

interface AssetPhotoFieldProps {
  value: File | null
  onChange: (file: File | null) => void
  /** The stored photo shown when no replacement is selected (edit mode). */
  existingPhotoUrl?: string
  error?: string
  disabled?: boolean
  required?: boolean
}

function isAcceptedPhotoType(type: string): boolean {
  return (ACCEPTED_PHOTO_TYPES as readonly string[]).includes(type)
}

/**
 * Single required asset photo field (PRD-020, DS-016): a file input, a local
 * preview, and a type/size check before anything is uploaded (ARCH-038).
 */
export function AssetPhotoField({
  value,
  onChange,
  existingPhotoUrl,
  error,
  disabled = false,
  required = false,
}: AssetPhotoFieldProps) {
  const { t } = useTranslation('assets')
  const inputId = useId()
  const helpId = `${inputId}-help`
  const errorId = `${inputId}-error`
  const [localError, setLocalError] = useState<string | null>(null)
  const previewUrl = useMemo(
    () => (value ? URL.createObjectURL(value) : null),
    [value],
  )

  useEffect(() => {
    if (!previewUrl) {
      return
    }

    return () => {
      URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target
    const file = input.files?.[0] ?? null
    input.value = ''

    if (!file) {
      return
    }

    if (!isAcceptedPhotoType(file.type)) {
      setLocalError(t('form.photo.errors.type'))
      return
    }

    if (file.size > MAX_PHOTO_BYTES) {
      setLocalError(t('form.photo.errors.size'))
      return
    }

    setLocalError(null)
    onChange(file)
  }

  function handleClear() {
    setLocalError(null)
    onChange(null)
  }

  const message = localError ?? error
  const previewSrc = value ? previewUrl : existingPhotoUrl
  const describedBy = message ? `${helpId} ${errorId}` : helpId

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label htmlFor={inputId} className="text-sm font-medium">
          {t('form.fields.photo')}
          {required ? (
            <span
              aria-hidden="true"
              className="text-[var(--color-status-out-fg)]"
            >
              {' '}
              *
            </span>
          ) : null}
        </Label>
        {value ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled}
            onClick={handleClear}
          >
            <X aria-hidden="true" />
            <span>{t('form.photo.clear')}</span>
          </Button>
        ) : null}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        {previewSrc ? (
          <img
            src={previewSrc}
            alt={t('form.photo.previewAlt')}
            className="h-32 w-32 rounded-[var(--radius-sm)] border object-cover"
          />
        ) : (
          <div
            aria-hidden="true"
            className="flex h-32 w-32 items-center justify-center rounded-[var(--radius-sm)] border border-dashed text-muted-foreground"
          >
            <ImagePlus className="size-8" />
          </div>
        )}

        <div className="flex min-w-0 flex-col gap-1">
          <Input
            id={inputId}
            type="file"
            accept={ACCEPT_ATTRIBUTE}
            disabled={disabled}
            aria-invalid={message ? true : undefined}
            aria-describedby={describedBy}
            onChange={handleChange}
          />
          <p id={helpId} className="text-sm text-muted-foreground">
            {t('form.photo.help')}
          </p>
          {value ? (
            <p
              dir="ltr"
              className="truncate text-xs text-muted-foreground"
              title={value.name}
            >
              {value.name}
            </p>
          ) : existingPhotoUrl ? (
            <p className="text-xs text-muted-foreground">
              {t('form.photo.current')}
            </p>
          ) : null}
        </div>
      </div>

      {message ? (
        <p
          id={errorId}
          role="alert"
          className="text-sm text-[var(--color-status-out-fg)]"
        >
          {message}
        </p>
      ) : null}
    </div>
  )
}
