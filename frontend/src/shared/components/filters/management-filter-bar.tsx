import { ListToolbar } from './list-toolbar'
import { useId, useState, type ReactNode } from 'react'
import { Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { getAssetDateError } from '@/shared/lib/asset-filter-params'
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
        <SelectContent className="z-[100]">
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

type Fields = Record<string, string>
interface Criterion {
  label: string
  value: string
  display?: string
}
function invalidRange(values: Fields, range: string) {
  return !!getAssetDateError({
    from: values[range + 'From'] ?? '',
    to: values[range + 'To'] ?? '',
  })
}
export function CompactManagementFilterBar({
  namespace,
  controls,
  total,
  criteria,
  children,
  validate,
}: {
  namespace: Namespace
  controls: Controls
  total?: number
  criteria: Record<string, Criterion>
  children: (draft: Fields, change: (values: Fields) => void) => ReactNode
  validate?: (values: Fields) => boolean
}) {
  const { t } = useTranslation(namespace)
  const id = useId()
  const [draft, setDraft] = useState<Fields>({})
  const fields = { ...criteria }
  for (const [key, value] of Object.entries(controls.dates)) {
    fields[key] = { label: t('filters.' + key), value }
  }
  const chips = Object.entries(fields)
    .filter(([, field]) => field.value)
    .map(([key, field]) => ({
      label: field.label,
      value: field.display ?? field.value,
      remove: () => controls.update({ [key]: '' }),
    }))
  function change(values: Fields) {
    setDraft((old) => ({ ...old, ...values }))
  }
  return (
    <section
      role="search"
      aria-label={t('filters.search')}
      className="mb-3 rounded-[var(--card-radius)] border border-[var(--color-border-default)] bg-[var(--color-surface-default)]"
    >
      <ListToolbar
        search={
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-[var(--color-text-muted)]"
            />
            <Input
              id={id}
              aria-label={t('filters.search')}
              className="ps-8"
              type="search"
              autoComplete="off"
              value={controls.input}
              onChange={(event) => controls.setInput(event.target.value)}
              placeholder={t('filters.placeholder')}
            />
          </div>
        }
        searched={!!controls.query.search}
        chips={chips}
        begin={() =>
          setDraft(
            Object.fromEntries(
              Object.entries(fields).map(([k, v]) => [k, v.value]),
            ),
          )
        }
        reset={controls.clear}
        apply={() => controls.update(draft)}
        invalid={
          invalidRange(draft, 'created') ||
          invalidRange(draft, 'updated') ||
          validate?.(draft) === false
        }
      >
        <div className="grid gap-3">
          {children(draft, change)}
          {(['created', 'updated'] as const).map((range) => {
            const invalid = invalidRange(draft, range)
            const errorId = id + range
            return (
              <div key={range} className="grid min-[360px]:grid-cols-2 gap-2">
                {['From', 'To'].map((side) => {
                  const key = range + side
                  return (
                    <div key={key} className="flex min-w-0 flex-col gap-1.5">
                      <label className={labelStyle} htmlFor={id + key}>
                        {t('filters.' + key)}
                      </label>
                      <DatePicker
                        id={id + key}
                        value={draft[key] ?? ''}
                        onChange={(value) => change({ [key]: value })}
                        aria-invalid={invalid || undefined}
                        aria-describedby={invalid ? errorId : undefined}
                      />
                    </div>
                  )
                })}
                {invalid && (
                  <p
                    id={errorId}
                    role="alert"
                    className="col-span-full text-sm text-[var(--color-status-out-fg)]"
                  >
                    {t('filters.invalidDate')}
                  </p>
                )}
              </div>
            )
          })}
        </div>
      </ListToolbar>
      <span
        aria-live="polite"
        className="block px-3.5 py-1 text-sm text-[var(--color-text-secondary)]"
      >
        {total === undefined ? '' : t('filters.results', { count: total })}
      </span>
    </section>
  )
}
