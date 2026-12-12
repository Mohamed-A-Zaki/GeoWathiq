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
 * Reusable, styled single-file upload (DS-016): a dashed dropzone that opens a
 * hidden file input, a preview, drag-and-drop, and a clear action. It is
 * presentational only; validation stays with the owning field (PRD-020).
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
    <div className={cn('flex flex-col gap-2', className)}>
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

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="flex h-32 w-32 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-sm)] border border-dashed text-muted-foreground">
          {previewSrc ? (
            <img
              src={previewSrc}
              alt={previewAlt}
              className="h-full w-full object-cover"
            />
          ) : (
            <ImagePlus className="size-8" aria-hidden="true" />
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-2">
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
              'flex w-full items-center justify-center gap-2 rounded-[var(--input-radius)] border border-dashed border-[var(--input-border)] px-4 py-6 text-sm font-medium transition-colors',
              'hover:border-[var(--input-border-focus)] hover:bg-[var(--color-surface-subtle)]',
              dragging &&
                'border-[var(--input-border-focus)] bg-[var(--color-surface-subtle)]',
              disabled && 'cursor-not-allowed opacity-60',
            )}
          >
            <Upload aria-hidden="true" className="size-4" />
            <span>{previewSrc ? replaceText : chooseText}</span>
          </button>

          {hint ? (
            <p id={helpId} className="text-sm text-muted-foreground">
              {hint}
            </p>
          ) : null}

          {value ? (
            <p
              dir="ltr"
              className="truncate text-xs text-muted-foreground"
              title={value.name}
            >
              {value.name}
            </p>
          ) : existingUrl && existingText ? (
            <p className="text-xs text-muted-foreground">{existingText}</p>
          ) : null}
        </div>
      </div>

      {error ? (
        <p
          id={errorId}
          role="alert"
          className="text-sm text-[var(--color-status-out-fg)]"
        >
          {error}
        </p>
      ) : null}
    </div>
  )
}
