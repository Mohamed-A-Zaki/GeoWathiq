import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ManagementSelect } from '@/shared/components/filters/management-filter-bar'
import { getAssetDateError } from '@/shared/lib/asset-filter-params'
import { ASSET_STATUS_OPTIONS } from '@/shared/lib/asset-status'
import { DatePicker } from '@/shared/ui/date-picker'
import { Button } from '@/shared/ui/button'
import type { DashboardCategoryCount, DashboardFilters } from '../types'

interface Props {
  applied: DashboardFilters
  categories: readonly DashboardCategoryCount[]
  commit: (filters: DashboardFilters) => void
}
export function DashboardFilterBar({ applied, categories, commit }: Props) {
  const [draft, setDraft] = useState(applied)
  const { t, i18n } = useTranslation('dashboard')
  const { t: assets } = useTranslation('assets')
  const { t: common } = useTranslation('common')
  const error = getAssetDateError({
    from: draft.from ?? '',
    to: draft.to ?? '',
  })
  const id = useId()
  const options = categories.map((c) => ({
    value: c.categoryId,
    label: i18n.dir() === 'rtl' ? c.nameAr : c.nameEn,
  }))
  if (draft.categoryId && !options.some((o) => o.value === draft.categoryId))
    options.push({ value: draft.categoryId, label: draft.categoryId })
  return (
    <form
      aria-label={t('filters.title')}
      onSubmit={(e) => {
        e.preventDefault()
        if (!error) commit(draft)
      }}
      className="mb-4 grid grid-cols-1 items-end gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-surface-default)] p-3.5 min-[641px]:grid-cols-2 min-[981px]:grid-cols-4 min-[1260px]:grid-cols-[1fr_1fr_1fr_1fr_auto]"
    >
      <ManagementSelect
        label={assets('filters.category')}
        all={assets('filters.all')}
        value={draft.categoryId}
        options={options}
        onChange={(categoryId) => setDraft({ ...draft, categoryId })}
      />
      <ManagementSelect
        label={assets('filters.status')}
        all={assets('filters.all')}
        value={draft.status}
        options={ASSET_STATUS_OPTIONS.map((o) => ({
          value: o.value,
          label: common(o.labelKey),
        }))}
        onChange={(status) => setDraft({ ...draft, status })}
      />
      {(['from', 'to'] as const).map((key) => (
        <div key={key} className="flex min-w-0 flex-col gap-1.5">
          <label
            className="text-[length:var(--field-label-size)] font-semibold text-[var(--field-label-fg)]"
            htmlFor={id + key}
          >
            {assets('filters.' + key)}
          </label>
          <DatePicker
            id={id + key}
            value={draft[key] ?? ''}
            onChange={(value) => setDraft({ ...draft, [key]: value })}
            aria-invalid={!!error}
            aria-describedby={error ? id : undefined}
          />
        </div>
      ))}
      <div className="flex gap-2 min-[641px]:max-[1260px]:col-span-full">
        <Button type="submit" className="flex-1" disabled={!!error}>
          {t('filters.apply')}
        </Button>
        <Button
          type="button"
          variant="secondary"
          className="flex-1"
          onClick={() => {
            setDraft({})
            commit({})
          }}
        >
          {t('filters.reset')}
        </Button>
      </div>
      {error && (
        <p
          role="alert"
          id={id}
          className="col-span-full text-sm text-[var(--color-status-out-fg)]"
        >
          {assets('filters.dateErrors.' + error)}
        </p>
      )}
    </form>
  )
}
