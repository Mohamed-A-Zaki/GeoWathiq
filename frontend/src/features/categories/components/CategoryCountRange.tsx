import { useId } from 'react'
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
  const invalid = !validCounts(value)
  const id = useId()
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
            placeholder={t('filters.countPlaceholder', {
              value: key === 'minAssetCount' ? 10 : 100,
            })}
            value={value[key]}
            onChange={(event) =>
              onChange({ ...value, [key]: event.target.value })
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
