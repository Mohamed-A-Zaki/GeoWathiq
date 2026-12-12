import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FileUpload } from '@/shared/ui/file-upload'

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
 * Single required asset photo field (PRD-020, DS-016): it keeps the type/size
 * checks before anything is uploaded (ARCH-038) and delegates the styled
 * uploader UI to the shared FileUpload component.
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
  const [localError, setLocalError] = useState<string | null>(null)

  function handleSelect(file: File | null) {
    if (!file) {
      setLocalError(null)
      onChange(null)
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

  return (
    <FileUpload
      value={value}
      onChange={handleSelect}
      accept={ACCEPT_ATTRIBUTE}
      disabled={disabled}
      existingUrl={existingPhotoUrl}
      label={t('form.fields.photo')}
      required={required}
      hint={t('form.photo.help')}
      error={localError ?? error}
      chooseText={t('form.photo.choose')}
      replaceText={t('form.photo.replace')}
      clearText={t('form.photo.clear')}
      previewAlt={t('form.photo.previewAlt')}
      existingText={t('form.photo.current')}
    />
  )
}
