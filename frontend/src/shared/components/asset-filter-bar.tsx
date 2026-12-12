import { useEffect, useRef, useState } from 'react'
import { Search, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  ASSET_STATUS_OPTIONS,
  type AssetStatusValue,
} from '@/shared/lib/asset-status'
import { useDebouncedValue } from '@/shared/lib/hooks/use-debounced-value'
import { cn } from '@/shared/lib/cn'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { FieldLabel } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select'

const ALL_FILTER_VALUE = 'all'
const SEARCH_DEBOUNCE_MS = 300

export interface AssetFilterCategoryOption {
  id: string
  name: string
}

/** The controlled filter values shared by the list and the map (PRD-022, PRD-026). */
export interface AssetFilterValues {
  search: string
  categoryId: string
  status: AssetStatusValue | ''
}

export interface AssetFilterBarProps {
  search: string
  categoryId: string
  status: AssetStatusValue | ''
  categories: readonly AssetFilterCategoryOption[]
  onChange: (values: AssetFilterValues) => void
  onClear: () => void
  className?: string
}

/**
 * One controlled filter bar for the asset list and the map: search, category,
 * and status, plus active-filter chips and a clear-all action (DS-016,
 * ARCH-022, ARCH-035). Category options arrive as props so the shared
 * component never imports the categories feature.
 */
export function AssetFilterBar({
  search,
  categoryId,
  status,
  categories,
  onChange,
  onClear,
  className,
}: AssetFilterBarProps) {
  const { t } = useTranslation()
  const [searchInput, setSearchInput] = useState(search)
  const [syncedSearch, setSyncedSearch] = useState(search)
  const debouncedSearch = useDebouncedValue(searchInput, SEARCH_DEBOUNCE_MS)
  const committedSearchRef = useRef(search)
  const onChangeRef = useRef(onChange)

  // Reset the local input when the parent supplies a new search value (for
  // example clear-all or browser navigation) without calling onChange back.
  if (search !== syncedSearch) {
    setSyncedSearch(search)
    setSearchInput(search)
  }

  useEffect(() => {
    committedSearchRef.current = search
  }, [search])

  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  useEffect(() => {
    if (debouncedSearch !== searchInput) {
      return
    }

    const nextSearch = debouncedSearch.trim()

    if (nextSearch === committedSearchRef.current) {
      return
    }

    committedSearchRef.current = nextSearch
    onChangeRef.current({
      search: nextSearch,
      categoryId,
      status,
    })
  }, [debouncedSearch, searchInput, categoryId, status])

  const trimmedSearch = search.trim()
  const activeCategory = categories.find(
    (category) => category.id === categoryId,
  )
  const activeStatus = ASSET_STATUS_OPTIONS.find(
    (option) => option.value === status,
  )

  const categoryLabel = categoryId ? (activeCategory?.name ?? categoryId) : ''
  const statusLabel = status
    ? activeStatus
      ? t(activeStatus.labelKey)
      : status
    : ''

  const activeFilterLabels = [
    ...(trimmedSearch ? [trimmedSearch] : []),
    ...(categoryLabel ? [categoryLabel] : []),
    ...(statusLabel ? [statusLabel] : []),
  ]
  const hasActiveFilters = activeFilterLabels.length > 0
  const announcement = hasActiveFilters
    ? t('filters.applied', {
        filters: activeFilterLabels.join(t('filters.separator')),
      })
    : t('filters.none')

  function emitFilters(values: AssetFilterValues) {
    onChangeRef.current(values)
  }

  function handleCategoryChange(value: string) {
    emitFilters({
      search,
      categoryId: value === ALL_FILTER_VALUE ? '' : value,
      status,
    })
  }

  function handleStatusChange(value: string) {
    emitFilters({
      search,
      categoryId,
      status: value === ALL_FILTER_VALUE ? '' : (value as AssetStatusValue),
    })
  }

  function handleRemoveSearch() {
    committedSearchRef.current = ''
    setSearchInput('')
    setSyncedSearch('')
    emitFilters({ search: '', categoryId, status })
  }

  function handleRemoveCategory() {
    emitFilters({ search, categoryId: '', status })
  }

  function handleRemoveStatus() {
    emitFilters({ search, categoryId, status: '' })
  }

  function handleClearAll() {
    committedSearchRef.current = ''
    setSearchInput('')
    setSyncedSearch('')
    onClear()
  }

  return (
    <section
      role="search"
      aria-label={t('filters.label')}
      className={cn('flex flex-col gap-3', className)}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <div className="flex min-w-48 flex-1 flex-col gap-1">
          <FieldLabel
            htmlFor="asset-filter-search"
            className="text-xs text-muted-foreground"
          >
            {t('filters.search.label')}
          </FieldLabel>
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id="asset-filter-search"
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder={t('filters.search.placeholder')}
              className="ps-9"
            />
          </div>
        </div>

        <div className="flex min-w-40 flex-col gap-1">
          <FieldLabel
            htmlFor="asset-filter-category"
            className="text-xs text-muted-foreground"
          >
            {t('filters.category.label')}
          </FieldLabel>
          <Select
            value={categoryId || ALL_FILTER_VALUE}
            onValueChange={handleCategoryChange}
          >
            <SelectTrigger
              id="asset-filter-category"
              className="w-full"
              aria-label={t('filters.category.label')}
            >
              <SelectValue placeholder={t('filters.category.all')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_FILTER_VALUE}>
                {t('filters.category.all')}
              </SelectItem>
              {categories.map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex min-w-40 flex-col gap-1">
          <FieldLabel
            htmlFor="asset-filter-status"
            className="text-xs text-muted-foreground"
          >
            {t('filters.status.label')}
          </FieldLabel>
          <Select
            value={status || ALL_FILTER_VALUE}
            onValueChange={handleStatusChange}
          >
            <SelectTrigger
              id="asset-filter-status"
              className="w-full"
              aria-label={t('filters.status.label')}
            >
              <SelectValue placeholder={t('filters.status.all')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_FILTER_VALUE}>
                {t('filters.status.all')}
              </SelectItem>
              {ASSET_STATUS_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {t(option.labelKey)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button
          type="button"
          variant="ghost"
          onClick={handleClearAll}
          disabled={!hasActiveFilters}
        >
          {t('filters.clearAll')}
        </Button>
      </div>

      {hasActiveFilters ? (
        <ul
          aria-label={t('filters.active')}
          className="flex flex-wrap items-center gap-2"
        >
          {trimmedSearch ? (
            <FilterChip
              label={trimmedSearch}
              removeLabel={t('filters.remove', { filter: trimmedSearch })}
              onRemove={handleRemoveSearch}
            />
          ) : null}
          {categoryLabel ? (
            <FilterChip
              label={categoryLabel}
              removeLabel={t('filters.remove', { filter: categoryLabel })}
              onRemove={handleRemoveCategory}
            />
          ) : null}
          {statusLabel ? (
            <FilterChip
              label={statusLabel}
              removeLabel={t('filters.remove', { filter: statusLabel })}
              onRemove={handleRemoveStatus}
            />
          ) : null}
        </ul>
      ) : null}

      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </section>
  )
}

interface FilterChipProps {
  label: string
  removeLabel: string
  onRemove: () => void
}

function FilterChip({ label, removeLabel, onRemove }: FilterChipProps) {
  return (
    <li>
      <Badge variant="secondary" className="gap-1 pe-1">
        <span className="max-w-40 truncate">{label}</span>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label={removeLabel}
          onClick={onRemove}
        >
          <X aria-hidden="true" />
        </Button>
      </Badge>
    </li>
  )
}
