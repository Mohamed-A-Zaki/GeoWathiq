import { useId, useState, type ReactNode } from 'react'
import { Search, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { getAssetDateError } from '@/shared/lib/asset-filter-params'
import { Button } from '@/shared/ui/button'
import { DatePicker } from '@/shared/ui/date-picker'
import { Input } from '@/shared/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select'
import type { useManagementFilters } from './use-management-filters'

type Controls = ReturnType<typeof useManagementFilters>
type Namespace = 'users' | 'categories'
const labelStyle =
  'text-[length:var(--field-label-size)] font-semibold text-[var(--field-label-fg)]'

export function ManagementSelect({
  label,
  value,
  options,
  all,
  onChange,
}: {
  label: string
  value?: string
  options: readonly { value: string; label: string }[]
  all: string
  onChange: (value: string) => void
}) {
  const id = useId()
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label className={labelStyle} htmlFor={id}>
        {label}
      </label>
      <Select
        value={value || 'all'}
        onValueChange={(item) => onChange(item === 'all' ? '' : item)}
      >
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{all}</SelectItem>
          {options.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

function DateRange({
  namespace,
  controls,
  range,
}: {
  namespace: Namespace
  controls: Controls
  range: 'created' | 'updated'
}) {
  const { t } = useTranslation(namespace)
  const id = useId()
  const start = range === 'created' ? 'createdFrom' : 'updatedFrom'
  const end = range === 'created' ? 'createdTo' : 'updatedTo'
  const [invalid, setInvalid] = useState<{ from: string; to: string } | null>(
    null,
  )
  const values = invalid ?? {
    from: controls.dates[start] ?? '',
    to: controls.dates[end] ?? '',
  }
  function change(next: typeof values) {
    if (getAssetDateError(next)) {
      setInvalid(next)
      return
    }
    setInvalid(null)
    controls.update({ [start]: next.from, [end]: next.to })
  }
  return (
    <div className="grid min-w-0 grid-cols-1 gap-2.5 sm:col-span-2 sm:grid-cols-2">
      {(['from', 'to'] as const).map((side) => (
        <div key={side} className="flex min-w-0 flex-col gap-1.5">
          <label className={labelStyle} htmlFor={id + side}>
            {t('filters.' + (side === 'from' ? start : end))}
          </label>
          <DatePicker
            id={id + side}
            value={values[side]}
            onChange={(v) => change({ ...values, [side]: v })}
            aria-invalid={invalid ? true : undefined}
            aria-describedby={invalid ? id : undefined}
          />
        </div>
      ))}
      {invalid ? (
        <p
          className="col-span-full text-sm text-[var(--color-status-out-fg)]"
          role="alert"
          id={id}
        >
          {t('filters.invalidDate')}
        </p>
      ) : null}
    </div>
  )
}

export function ManagementFilterBar({
  namespace,
  controls,
  children,
  total,
}: {
  namespace: Namespace
  controls: Controls
  children: ReactNode
  total?: number
}) {
  const { t } = useTranslation(namespace)
  const id = useId()
  return (
    <section
      role="search"
      aria-label={t('filters.search')}
      className="mb-3 grid grid-cols-1 items-end gap-3 rounded-[var(--card-radius)] border border-[var(--color-border-default)] bg-[var(--color-surface-default)] p-3.5 sm:grid-cols-2 xl:grid-cols-4"
    >
      <div className="flex min-w-0 flex-col gap-1.5 sm:col-span-2">
        <label className={labelStyle} htmlFor={id}>
          {t('filters.search')}
        </label>
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-[var(--color-text-muted)]"
          />
          <Input
            id={id}
            className="ps-8"
            type="search"
            autoComplete="off"
            value={controls.input}
            onChange={(event) => controls.setInput(event.target.value)}
            placeholder={t('filters.placeholder')}
          />
        </div>
      </div>
      {children}
      {(['created', 'updated'] as const).map((range) => (
        <DateRange
          key={range + controls.reset}
          namespace={namespace}
          controls={controls}
          range={range}
        />
      ))}
      <div className="col-span-full flex items-center justify-between gap-2">
        <span
          className="text-sm text-[var(--color-text-secondary)]"
          aria-live="polite"
        >
          {total === undefined ? '' : t('filters.results', { count: total })}
        </span>
        <Button type="button" variant="ghost" onClick={controls.clear}>
          <X aria-hidden="true" className="size-4" />
          {t('filters.clear')}
        </Button>
      </div>
    </section>
  )
}
