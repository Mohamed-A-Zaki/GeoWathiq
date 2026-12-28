import { ListToolbar } from './list-toolbar'
import { useEffect, useId, useRef, useState } from 'react'
import { Search, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  ASSET_STATUS_OPTIONS,
  type AssetStatusValue,
} from '@/shared/lib/asset-status'
import {
  getAssetDateError,
  type AssetFilterValues,
} from '@/shared/lib/asset-filter-params'
import { useDebouncedValue } from '@/shared/lib/hooks/use-debounced-value'
import { cn } from '@/shared/lib/cn'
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

const ALL_FILTER_VALUE = 'all'
const SEARCH_DEBOUNCE_MS = 150

export interface AssetFilterCategoryOption {
  id: string
  name: string
}

export interface AssetFilterBarProps {
  /** Controlled shared filter values from the URL or screen state. */
  values: AssetFilterValues
  /** Complete category options in the active UI language (PRD-036). */
  categories: readonly AssetFilterCategoryOption[]
  /** Called when a valid filter value changes (search after the debounce). */
  onChange: (values: AssetFilterValues) => void
  /** Clears search, category, status, and date range in one action. */
  onClear: () => void
  compact?: boolean
  className?: string
}

/**
 * Shared asset search/filter controls reused by the registry list and the map
 * (PRD-022, PRD-026, TASK-025, DS-040). Layout and ordering follow the
 * approved prototype: search (flex 2), category, status, registration from/to,
 * and a clear-filters ghost action. Category options arrive as props so the
 * shared component never imports the categories feature.
 */
export function AssetFilterBar({
  values,
  categories,
  onChange,
  onClear,
  compact = false,
  className,
}: AssetFilterBarProps) {
  const { t } = useTranslation('assets')
  const { t: commonT } = useTranslation('common')
  const baseId = useId()
  const searchId = `${baseId}-search`
  const categoryId = `${baseId}-category`
  const statusId = `${baseId}-status`
  const fromId = `${baseId}-from`
  const toId = `${baseId}-to`
  const dateErrorId = `${baseId}-date-error`

  const [searchInput, setSearchInput] = useState(values.search)
  const [syncedSearch, setSyncedSearch] = useState(values.search)
  const debouncedSearch = useDebouncedValue(searchInput, SEARCH_DEBOUNCE_MS)
  const valuesRef = useRef(values)
  const committedSearchRef = useRef(values.search)
  const onChangeRef = useRef(onChange)

  // Reset the local input when the parent supplies a new search value (for
  // example clear-all or browser navigation) without calling onChange back.
  if (values.search !== syncedSearch) {
    setSyncedSearch(values.search)
    setSearchInput(values.search)
  }

  useEffect(() => {
    valuesRef.current = values
  }, [values])

  useEffect(() => {
    committedSearchRef.current = values.search
  }, [values.search])

  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  useEffect(() => {
    if (debouncedSearch !== searchInput) {
      return
    }

    // Keep the typed text untouched for display/URL; the shared serializer
    // trims only for the API request and the effective-search check.
    const nextSearch = debouncedSearch

    if (nextSearch === committedSearchRef.current) {
      return
    }

    committedSearchRef.current = nextSearch
    const next = { ...valuesRef.current, search: nextSearch }
    valuesRef.current = next
    onChangeRef.current(next)
  }, [debouncedSearch, searchInput])

  const [draft, setDraft] = useState(values)
  const fields = compact ? draft : values
  const dateError = getAssetDateError(fields)

  function emit(partial: Partial<AssetFilterValues>) {
    if (compact) {
      setDraft((old) => ({ ...old, ...partial }))
      return
    }
    const next = { ...valuesRef.current, ...partial }
    valuesRef.current = next
    onChangeRef.current(next)
  }

  function handleCategoryChange(value: string) {
    emit({
      categoryId: value === ALL_FILTER_VALUE ? '' : value,
    })
  }

  function handleStatusChange(value: string) {
    emit({
      status: value === ALL_FILTER_VALUE ? '' : (value as AssetStatusValue),
    })
  }

  function handleClearAll() {
    committedSearchRef.current = ''
    setSearchInput('')
    setSyncedSearch('')
    valuesRef.current = {
      search: '',
      categoryId: '',
      status: '',
      from: '',
      to: '',
    }
    onClear()
  }

  const search = (
    <div
      className={
        compact
          ? 'w-full'
          : 'flex min-w-[210px] max-w-full flex-[2] flex-col gap-1.5'
      }
    >
      <label
        hidden={compact}
        htmlFor={searchId}
        className="text-[length:var(--field-label-size)] leading-[1.4] font-semibold text-[var(--field-label-fg)]"
      >
        {t('filters.searchLabel')}
      </label>
      <div className="relative">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute start-2.5 top-1/2 size-[var(--icon-size-md)] -translate-y-1/2 text-[var(--color-text-muted)]"
        />
        <Input
          id={searchId}
          aria-label={t('filters.searchLabel')}
          type="search"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder={t('filters.searchPlaceholder')}
          className="h-[var(--input-height-md)] ps-8 text-[length:var(--input-font)]"
        />
      </div>
    </div>
  )
  const controls = (
    <>
      <div className="flex min-w-[140px] max-w-full flex-1 flex-col gap-1.5">
        <label
          htmlFor={categoryId}
          className="text-[length:var(--field-label-size)] leading-[1.4] font-semibold text-[var(--field-label-fg)]"
        >
          {t('filters.category')}
        </label>
        <Select
          value={fields.categoryId || ALL_FILTER_VALUE}
          onValueChange={handleCategoryChange}
        >
          <SelectTrigger
            id={categoryId}
            className="h-[var(--input-height-md)] w-full text-[length:var(--input-font)]"
            aria-label={t('filters.category')}
          >
            <SelectValue placeholder={t('filters.all')} />
          </SelectTrigger>
          <SelectContent className={compact ? 'z-[100]' : undefined}>
            <SelectItem value={ALL_FILTER_VALUE}>{t('filters.all')}</SelectItem>
            {categories.map((category) => (
              <SelectItem key={category.id} value={category.id}>
                {category.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex min-w-[140px] max-w-full flex-1 flex-col gap-1.5">
        <label
          htmlFor={statusId}
          className="text-[length:var(--field-label-size)] leading-[1.4] font-semibold text-[var(--field-label-fg)]"
        >
          {t('filters.status')}
        </label>
        <Select
          value={fields.status || ALL_FILTER_VALUE}
          onValueChange={handleStatusChange}
        >
          <SelectTrigger
            id={statusId}
            className="h-[var(--input-height-md)] w-full text-[length:var(--input-font)]"
            aria-label={t('filters.status')}
          >
            <SelectValue placeholder={t('filters.all')} />
          </SelectTrigger>
          <SelectContent className={compact ? 'z-[100]' : undefined}>
            <SelectItem value={ALL_FILTER_VALUE}>{t('filters.all')}</SelectItem>
            {ASSET_STATUS_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {commonT(option.labelKey)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div
        className={
          compact
            ? 'grid grid-cols-2 gap-2 max-[360px]:grid-cols-1 [&>div]:min-w-0'
            : 'contents'
        }
      >
        <div className="flex min-w-[132px] max-w-full flex-[0_1_150px] flex-col gap-1.5">
          <label
            htmlFor={fromId}
            className="text-[length:var(--field-label-size)] leading-[1.4] font-semibold text-[var(--field-label-fg)]"
          >
            {t('filters.from')}
          </label>
          <DatePicker
            id={fromId}
            value={fields.from}
            onChange={(next) => emit({ from: next })}
            aria-invalid={dateError ? true : undefined}
            aria-describedby={dateError ? dateErrorId : undefined}
            className="px-2.5"
          />
        </div>

        <div className="flex min-w-[132px] max-w-full flex-[0_1_150px] flex-col gap-1.5">
          <label
            htmlFor={toId}
            className="text-[length:var(--field-label-size)] leading-[1.4] font-semibold text-[var(--field-label-fg)]"
          >
            {t('filters.to')}
          </label>
          <DatePicker
            id={toId}
            value={fields.to}
            onChange={(next) => emit({ to: next })}
            aria-invalid={dateError ? true : undefined}
            aria-describedby={dateError ? dateErrorId : undefined}
            className="px-2.5"
          />
        </div>
      </div>{' '}
      {dateError ? (
        <p
          id={dateErrorId}
          role="alert"
          className="w-full text-[11.5px] leading-[1.5] text-[var(--color-status-out-fg)]"
        >
          {t(`filters.dateErrors.${dateError}`)}
        </p>
      ) : null}
    </>
  )
  if (compact) {
    const status = ASSET_STATUS_OPTIONS.find((o) => o.value === values.status)
    const chips = (
      [
        [
          'categoryId',
          t('filters.category'),
          categories.find((c) => c.id === values.categoryId)?.name ??
            values.categoryId,
        ],
        ['status', t('filters.status'), status ? commonT(status.labelKey) : ''],
        ['from', t('filters.from'), values.from],
        ['to', t('filters.to'), values.to],
      ] as const
    )
      .filter(([key]) => values[key])
      .map(([key, label, value]) => ({
        label,
        value,
        remove: () => onChange({ ...values, [key]: '' }),
      }))
    return (
      <ListToolbar
        search={search}
        searched={!!values.search.trim()}
        chips={chips}
        invalid={!!dateError}
        begin={() => setDraft(values)}
        apply={() => onChange({ ...draft, search: values.search })}
        reset={handleClearAll}
      >
        <div className="flex flex-col gap-3">{controls}</div>
      </ListToolbar>
    )
  }
  return (
    <section
      role="search"
      aria-label={t('filters.label')}
      className={cn(
        'flex flex-wrap items-end gap-2.5 border-b border-[var(--color-border-default)] bg-[var(--color-surface-default)] px-3.5 py-3',
        className,
      )}
    >
      {search}
      {controls}{' '}
      <Button
        type="button"
        variant="ghost"
        onClick={handleClearAll}
        className="h-[var(--button-height-md)] px-[14px] text-[length:var(--button-font-md)] font-medium text-[var(--color-text-secondary)]"
      >
        <X className="size-4" aria-hidden="true" />
        <span>{t('filters.clear')}</span>
      </Button>
    </section>
  )
}
