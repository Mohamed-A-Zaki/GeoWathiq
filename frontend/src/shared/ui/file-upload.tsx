import { ImagePlus, Upload, X } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { ChangeEvent, DragEvent } from 'react'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import { FieldLabel } from '@/shared/ui/field'

export interface FileUploadProps {
  /** Optional id; a stable one is generated when omitted. */
  id?: string
  /** The currently selected file, or null. */
  value: File | null
  /** Called with the selected file, or null when the selection is cleared. */
  onChange: (file: File | null) => void
  /** The `accept` attribute for the file input. */
  accept?: string
  disabled?: boolean
  /** The stored upload shown when no replacement is selected. */
  existingUrl?: string
  label: string
  required?: boolean
  hint?: string
  error?: string
  chooseText: string
  replaceText: string
  clearText: string
  previewAlt: string
  /** Text shown when a stored upload is displayed. */
  existingText?: string
  className?: string
}

/**
 * Reusable, styled single-file upload (DS-016, DS-040): a dashed dropzone that
 * opens a hidden file input, a preview, drag-and-drop, and a clear action. It
 * is presentational only; validation stays with the owning field (PRD-020).
 */
export function FileUpload({
  id,
  value,
  onChange,
  accept,
  disabled = false,
  existingUrl,
  label,
  required = false,
  hint,
  error,
  chooseText,
  replaceText,
  clearText,
  previewAlt,
  existingText,
  className,
}: FileUploadProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const helpId = hint ? `${inputId}-help` : undefined
  const errorId = error ? `${inputId}-error` : undefined
  const describedBy = [helpId, errorId].filter(Boolean).join(' ') || undefined

  const inputRef = useRef<HTMLInputElement | null>(null)
  const [dragging, setDragging] = useState(false)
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

  const previewSrc = previewUrl ?? existingUrl

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target
    const file = input.files?.[0] ?? null
    input.value = ''

    if (file) {
      onChange(file)
    }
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

    const file = event.dataTransfer.files?.[0]

    if (file) {
      onChange(file)
    }
  }

  return (
    <div className={cn('flex flex-col gap-[var(--field-gap)]', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <FieldLabel htmlFor={inputId} required={required}>
          {label}
        </FieldLabel>
        {value ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled}
            onClick={() => onChange(null)}
          >
            <X aria-hidden="true" />
            <span>{clearText}</span>
          </Button>
        ) : null}
      </div>

      <input
        id={inputId}
        ref={inputRef}
        type="file"
        accept={accept}
        disabled={disabled}
        className="sr-only"
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        onChange={handleInputChange}
      />

      <button
        type="button"
        disabled={disabled}
        aria-describedby={describedBy}
        onClick={openPicker}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          'photo-drop flex w-full flex-col items-center justify-center gap-2 rounded-[var(--asset-photo-drop-radius)] border-[length:var(--asset-photo-drop-border-width)] border-dashed border-[var(--color-neutral-300)] bg-[var(--color-neutral-50)] p-[var(--asset-photo-drop-padding)] text-center text-[length:var(--text-md)] font-medium text-[var(--color-text-secondary)] transition-colors duration-fast ease-out',
          'hover:border-[var(--asset-photo-drop-hover-border)] hover:bg-[var(--asset-photo-drop-hover-bg)]',
          dragging &&
            'border-[var(--asset-photo-drop-hover-border)] bg-[var(--asset-photo-drop-hover-bg)]',
          disabled && 'cursor-not-allowed opacity-60',
        )}
      >
        <Upload
          aria-hidden="true"
          className="size-[var(--icon-size-md)] text-[var(--color-text-muted)]"
        />
        <span>{previewSrc ? replaceText : chooseText}</span>
      </button>

      {previewSrc || value || (existingUrl && existingText) ? (
        <div className="flex items-center gap-[var(--asset-photo-preview-gap)] rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--asset-photo-preview-bg)] p-[var(--asset-photo-preview-padding)]">
          <div className="flex size-[var(--asset-photo-thumb-size)] shrink-0 items-center justify-center overflow-hidden rounded-[var(--asset-photo-thumb-radius)] border border-[var(--color-border-default)] bg-[image:var(--asset-photo-thumb-gradient)] text-[var(--color-primary-700)]">
            {previewSrc ? (
              <img
                src={previewSrc}
                alt={previewAlt}
                className="h-full w-full object-cover"
              />
            ) : (
              <ImagePlus
                className="size-[var(--icon-size-md)]"
                aria-hidden="true"
              />
            )}
          </div>
          <div className="min-w-0 flex-1">
            {value ? (
              <p
                className="truncate text-[length:var(--text-sm-plus)] font-medium text-[var(--color-text-primary)]"
                title={value.name}
              >
                {value.name}
              </p>
            ) : existingUrl && existingText ? (
              <p className="text-[length:var(--text-sm-plus)] text-[var(--color-text-muted)]">
                {existingText}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      {hint ? (
        <p
          id={helpId}
          className="text-[length:var(--field-help-size)] leading-snug text-[var(--field-help-fg)]"
        >
          {hint}
        </p>
      ) : null}

      {error ? (
        <p
          id={errorId}
          role="alert"
          className="text-[length:var(--field-error-size)] leading-snug text-[var(--field-error-fg)]"
        >
          {error}
        </p>
      ) : null}
    </div>
  )
}
