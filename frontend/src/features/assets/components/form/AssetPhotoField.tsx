import { Camera, ImagePlus, Trash2 } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { ChangeEvent, DragEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import {
  validatePhotoFile,
  type PhotoFileValidationErrorCode,
} from '@/shared/validation'

export interface AssetPhotoFieldProps {
  /** The newly selected replacement photo, or null. */
  selectedPhoto: File | null
  /** True when the stored photo was marked for removal in edit mode. */
  removeExisting: boolean
  /** The stored photo URL shown until replaced or removed. */
  existingPhotoUrl?: string
  error?: string
  disabled?: boolean
  onSelect: (file: File) => void
  onRemove: () => void
  onInvalid: (code: PhotoFileValidationErrorCode) => void
}

/**
 * Optional single asset photo (PRD-020, DS-016, DS-040): dashed drop zone,
 * camera placeholder, preview with revoked object URL, replace, and remove.
 * Files are validated locally with the shared photo rules before any upload.
 */
export function AssetPhotoField({
  selectedPhoto,
  removeExisting,
  existingPhotoUrl,
  error,
  disabled = false,
  onSelect,
  onRemove,
  onInvalid,
}: AssetPhotoFieldProps) {
  const { t } = useTranslation('asset-form')
  const inputId = useId()
  const errorId = `${inputId}-error`
  const hintId = `${inputId}-hint`
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [dragging, setDragging] = useState(false)

  const previewUrl = useMemo(
    () => (selectedPhoto ? URL.createObjectURL(selectedPhoto) : null),
    [selectedPhoto],
  )

  useEffect(() => {
    if (!previewUrl) {
      return
    }

    return () => {
      URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const showExisting = Boolean(
    existingPhotoUrl && !removeExisting && !selectedPhoto,
  )
  const previewSrc = previewUrl ?? (showExisting ? existingPhotoUrl : undefined)
  const describedBy =
    [hintId, error ? errorId : undefined].filter(Boolean).join(' ') || undefined

  function handleFile(file: File | null) {
    if (!file) {
      return
    }

    const code = validatePhotoFile(file, { required: false })

    if (code) {
      onInvalid(code)
      return
    }

    onSelect(file)
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target
    const file = input.files?.[0] ?? null
    input.value = ''
    handleFile(file)
  }

  function openPicker() {
    if (!disabled) {
      inputRef.current?.click()
    }
  }

  function handleDragOver(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault()
    if (!disabled) {
      setDragging(true)
    }
  }

  function handleDragLeave() {
    setDragging(false)
  }

  function handleDrop(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault()
    setDragging(false)
    if (disabled) {
      return
    }
    handleFile(event.dataTransfer.files?.[0] ?? null)
  }

  return (
    <div className="asset-form__photo">
      <label htmlFor={inputId} className="asset-form__label">
        {t('fields.photo')}
      </label>
      <input
        id={inputId}
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,.jpg,.jpeg,.png"
        className="asset-form__photo-input"
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        onChange={handleInputChange}
      />

      {previewSrc ? (
        <div className="asset-form__photo-preview">
          <div className="asset-form__photo-thumb">
            <img src={previewSrc} alt={t('photo.previewAlt')} />
          </div>
          <div className="asset-form__photo-info">
            <div className="asset-form__photo-name">
              {selectedPhoto ? selectedPhoto.name : t('photo.saved')}
            </div>
            <div id={hintId} className="asset-form__help">
              {t('fields.photoHint')}
            </div>
          </div>
          <div className="asset-form__photo-actions">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled}
              onClick={openPicker}
            >
              {t('photo.replace')}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={disabled}
              aria-label={t('photo.remove')}
              onClick={onRemove}
            >
              <Trash2 aria-hidden="true" />
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled}
          aria-describedby={describedBy}
          className={cn(
            'asset-form__photo-drop',
            dragging && 'asset-form__photo-drop--dragging',
          )}
          onClick={openPicker}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          {dragging ? (
            <ImagePlus aria-hidden="true" />
          ) : (
            <Camera aria-hidden="true" />
          )}
          <strong>{t('photo.choose')}</strong>
          <span id={hintId} className="asset-form__help">
            {t('fields.photoHint')}
          </span>
        </button>
      )}

      {error ? (
        <p id={errorId} role="alert" className="asset-form__field-error">
          {error}
        </p>
      ) : null}
    </div>
  )
}
