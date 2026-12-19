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

  const dateError = getAssetDateError(values)

  function emit(partial: Partial<AssetFilterValues>) {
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

  return (
    <section
      role="search"
      aria-label={t('filters.label')}
      className={cn(
        'flex flex-wrap items-end gap-2.5 border-b border-[var(--color-border-default)] bg-[var(--color-surface-default)] px-3.5 py-3',
        className,
      )}
    >
      <div className="flex min-w-[210px] max-w-full flex-[2] flex-col gap-1.5">
        <label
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
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder={t('filters.searchPlaceholder')}
            className="h-[var(--input-height-md)] ps-8 text-[length:var(--input-font)]"
          />
        </div>
      </div>

      <div className="flex min-w-[140px] max-w-full flex-1 flex-col gap-1.5">
        <label
          htmlFor={categoryId}
          className="text-[length:var(--field-label-size)] leading-[1.4] font-semibold text-[var(--field-label-fg)]"
        >
          {t('filters.category')}
        </label>
        <Select
          value={values.categoryId || ALL_FILTER_VALUE}
          onValueChange={handleCategoryChange}
        >
          <SelectTrigger
            id={categoryId}
            className="h-[var(--input-height-md)] w-full text-[length:var(--input-font)]"
            aria-label={t('filters.category')}
          >
            <SelectValue placeholder={t('filters.all')} />
          </SelectTrigger>
          <SelectContent>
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
          value={values.status || ALL_FILTER_VALUE}
          onValueChange={handleStatusChange}
        >
          <SelectTrigger
            id={statusId}
            className="h-[var(--input-height-md)] w-full text-[length:var(--input-font)]"
            aria-label={t('filters.status')}
          >
            <SelectValue placeholder={t('filters.all')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_FILTER_VALUE}>{t('filters.all')}</SelectItem>
            {ASSET_STATUS_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {commonT(option.labelKey)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex min-w-[132px] max-w-full flex-[0_1_150px] flex-col gap-1.5">
        <label
          htmlFor={fromId}
          className="text-[length:var(--field-label-size)] leading-[1.4] font-semibold text-[var(--field-label-fg)]"
        >
          {t('filters.from')}
        </label>
        <Input
          id={fromId}
          type="date"
          value={values.from}
          onChange={(event) => emit({ from: event.target.value })}
          aria-invalid={dateError ? true : undefined}
          aria-describedby={dateError ? dateErrorId : undefined}
          className="h-[var(--input-height-md)] px-2.5 text-[length:var(--input-font)]"
        />
      </div>

      <div className="flex min-w-[132px] max-w-full flex-[0_1_150px] flex-col gap-1.5">
        <label
          htmlFor={toId}
          className="text-[length:var(--field-label-size)] leading-[1.4] font-semibold text-[var(--field-label-fg)]"
        >
          {t('filters.to')}
        </label>
        <Input
          id={toId}
          type="date"
          value={values.to}
          onChange={(event) => emit({ to: event.target.value })}
          aria-invalid={dateError ? true : undefined}
          aria-describedby={dateError ? dateErrorId : undefined}
          className="h-[var(--input-height-md)] px-2.5 text-[length:var(--input-font)]"
        />
      </div>

      <Button
        type="button"
        variant="ghost"
        onClick={handleClearAll}
        className="h-[var(--button-height-md)] px-[14px] text-[length:var(--button-font-md)] font-medium text-[var(--color-text-secondary)]"
      >
        <X className="size-4" aria-hidden="true" />
        <span>{t('filters.clear')}</span>
      </Button>

      {dateError ? (
        <p
          id={dateErrorId}
          role="alert"
          className="w-full text-[11.5px] leading-[1.5] text-[var(--color-status-out-fg)]"
        >
          {t(`filters.dateErrors.${dateError}`)}
        </p>
      ) : null}
    </section>
  )
}
