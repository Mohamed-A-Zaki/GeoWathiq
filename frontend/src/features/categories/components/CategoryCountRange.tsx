import { useId, useState } from 'react'
import { useLocation, useNavigationType } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Input } from '@/shared/ui/input'
import { validCounts, type CountRange } from '../countRange'

export function CategoryCountRange({
  value,
  onChange,
}: {
  value: CountRange
  onChange: (value: CountRange) => void
}) {
  const { t } = useTranslation('categories')
  // Navigation can commit after the next keystroke. Keep both input values
  // together immediately, but only publish a valid range to the URL.
  const [shown, setShown] = useState(value)
  const { key } = useLocation()
  const navigation = useNavigationType()
  const [lastKey, setLastKey] = useState(key)
  if (lastKey !== key) {
    setLastKey(key)
    if (navigation === 'POP') setShown(value)
  }
  const invalid = !validCounts(shown)
  const id = useId()
  function change(next: CountRange) {
    setShown(next)
    if (validCounts(next)) onChange(next)
  }
  return (
    <div className="grid min-w-0 grid-cols-1 gap-2.5 sm:grid-cols-2">
      {(['minAssetCount', 'maxAssetCount'] as const).map((key) => (
        <div key={key} className="flex min-w-0 flex-col gap-1.5">
          <label
            htmlFor={id + key}
            className="text-[length:var(--field-label-size)] font-semibold text-[var(--field-label-fg)]"
          >
            {key === 'minAssetCount' ? t('filters.min') : t('filters.max')}
          </label>
          <Input
            id={id + key}
            inputMode="numeric"
            value={shown[key]}
            onChange={(event) =>
              change({ ...shown, [key]: event.target.value })
            }
            aria-invalid={invalid ? true : undefined}
            aria-describedby={invalid ? id : undefined}
          />
        </div>
      ))}
      {invalid ? (
        <p
          role="alert"
          id={id}
          className="col-span-full text-sm text-[var(--color-status-out-fg)]"
        >
          {t('filters.invalidCount')}
        </p>
      ) : null}
    </div>
  )
}
