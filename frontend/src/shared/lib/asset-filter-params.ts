import { ASSET_STATUS_VALUES, type AssetStatusValue } from './asset-status'

/**
 * Shared asset search/filter state used by the registry list and the map
 * (PRD-022, PRD-026). Values are kept as entered so the UI never rewrites the
 * search text or dates; the serializers remove only empty values and trim the
 * search term for transport.
 */
export interface AssetFilterValues {
  search: string
  categoryId: string
  status: AssetStatusValue | ''
  from: string
  to: string
}

/** Empty filter state for the list and map screens. */
export const EMPTY_ASSET_FILTER_VALUES: AssetFilterValues = {
  search: '',
  categoryId: '',
  status: '',
  from: '',
  to: '',
}

/** A sortable asset column as accepted by `GET /api/v1/assets` (TDR-024). */
export type AssetColumnSortField = 'asset_number' | 'name' | 'created_at'

/** List-only sort values; `relevance` applies only while searching. */
export type AssetListSortField = AssetColumnSortField | 'relevance'

/** Allowed sort directions. */
export type AssetListSortOrder = 'asc' | 'desc'

/**
 * Normalized shared search/filter query parameters. The list and map
 * serializers both build from this shape so their filter semantics cannot
 * drift apart (PRD-026).
 */
export interface SerializedAssetFilterParams {
  search?: string
  categoryId?: string
  status?: AssetStatusValue
  from?: string
  to?: string
}

/**
 * Query parameters for `GET /api/v1/assets`. `sort`, `order`, and `page` are
 * list-only and are never produced by the map serializer (TDR-024).
 */
export interface SerializedAssetListParams extends SerializedAssetFilterParams {
  sort?: AssetListSortField
  order?: AssetListSortOrder
  page?: number
}

/** Input accepted by the list serializer: filters plus list-only controls. */
export interface AssetListQueryInput extends AssetFilterValues {
  /** Explicit column sort; omit or pass `relevance` for no chosen column. */
  sort?: AssetListSortField
  order?: AssetListSortOrder
  page?: number
}

export const ASSET_COLUMN_SORT_FIELDS: readonly AssetColumnSortField[] = [
  'asset_number',
  'name',
  'created_at',
]

export const ASSET_LIST_SORT_FIELDS: readonly AssetListSortField[] = [
  ...ASSET_COLUMN_SORT_FIELDS,
  'relevance',
]

export const ASSET_LIST_SORT_ORDERS: readonly AssetListSortOrder[] = [
  'asc',
  'desc',
]

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/

/** Parses a positive integer page from a URL value; falls back to 1. */
export function parseAssetPage(value: string | null | undefined): number {
  if (!value || !/^[1-9]\d*$/.test(value.trim())) {
    return 1
  }

  const parsed = Number(value)
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : 1
}

/** Parses an explicit column sort; `relevance` and unknown values mean none. */
export function parseAssetColumnSort(
  value: string | null | undefined,
): AssetColumnSortField | null {
  return ASSET_COLUMN_SORT_FIELDS.includes(value as AssetColumnSortField)
    ? (value as AssetColumnSortField)
    : null
}

/** Parses a sort direction, defaulting to `null` when absent/invalid. */
export function parseAssetSortOrder(
  value: string | null | undefined,
): AssetListSortOrder | null {
  return ASSET_LIST_SORT_ORDERS.includes(value as AssetListSortOrder)
    ? (value as AssetListSortOrder)
    : null
}

/** Parses a status filter value from the URL; invalid values are ignored. */
export function parseAssetStatus(
  value: string | null | undefined,
): AssetStatusValue | '' {
  return ASSET_STATUS_VALUES.includes(value as AssetStatusValue)
    ? (value as AssetStatusValue)
    : ''
}

/** The default direction when a column is selected (registration date newest first). */
export function defaultAssetSortOrder(
  field: AssetColumnSortField,
): AssetListSortOrder {
  return field === 'created_at' ? 'desc' : 'asc'
}

/** True when the search text is effective after trimming whitespace. */
export function hasEffectiveAssetSearch(
  search: string | null | undefined,
): boolean {
  return Boolean(search && search.trim().length > 0)
}

/** True when any shared search or filter value is active. */
export function hasActiveAssetFilters(values: AssetFilterValues): boolean {
  return Boolean(
    hasEffectiveAssetSearch(values.search) ||
    values.categoryId ||
    values.status ||
    values.from ||
    values.to,
  )
}

/**
 * Strict `YYYY-MM-DD` Gregorian calendar date validation matching the API
 * contract (PRD-042, TASK-015). The date string itself is never rewritten.
 */
export function isValidAssetFilterDate(value: string): boolean {
  const match = DATE_PATTERN.exec(value)
  if (!match) {
    return false
  }

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (year < 1 || month < 1 || month > 12 || day < 1) {
    return false
  }

  const leapYear = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
  const daysInMonth = [
    31,
    leapYear ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ]
  return day <= daysInMonth[month - 1]
}

export type AssetDateError = 'invalidDate' | 'invalidRange'

/**
 * Client-side validation for the optional registration-date range: each set
 * boundary must be a real Gregorian date and `from` must not be after `to`
 * (PRD-022, TDR-022). Returns null when the range is valid or open.
 */
export function getAssetDateError(
  values: Pick<AssetFilterValues, 'from' | 'to'>,
): AssetDateError | null {
  if (values.from && !isValidAssetFilterDate(values.from)) {
    return 'invalidDate'
  }

  if (values.to && !isValidAssetFilterDate(values.to)) {
    return 'invalidDate'
  }

  if (values.from && values.to && values.from > values.to) {
    return 'invalidRange'
  }

  return null
}

/**
 * Serializes the shared search and filters identically for the list and the
 * map. Empty/whitespace-only values are omitted; date strings travel
 * unchanged as Riyadh business dates (`YYYY-MM-DD`).
 */
export function serializeAssetFilterParams(
  values: Partial<AssetFilterValues> | null | undefined,
): SerializedAssetFilterParams {
  const source = values ?? {}
  const params: SerializedAssetFilterParams = {}
  const search = source.search?.trim()

  if (search) {
    params.search = search
  }

  if (source.categoryId) {
    params.categoryId = source.categoryId
  }

  if (source.status && ASSET_STATUS_VALUES.includes(source.status)) {
    params.status = source.status
  }

  if (source.from) {
    params.from = source.from
  }

  if (source.to) {
    params.to = source.to
  }

  return params
}

/**
 * Map feed serializer: only the shared filter parameters. List-only
 * `sort`, `order`, `page`, and `relevance` are never included (TDR-024).
 */
export function serializeAssetMapParams(
  values: Partial<AssetFilterValues> | null | undefined,
): SerializedAssetFilterParams {
  return serializeAssetFilterParams(values)
}

/**
 * List serializer: shared filters plus the relevance/column-sort contract
 * (TDR-024):
 * - explicit column sort -> `sort=<column>&order=<asc|desc>` (overrides relevance);
 * - no column sort + effective search -> `sort=relevance` with no `order`;
 * - no column sort + no effective search -> omit `sort` and `order` so the API
 *   newest-first default applies.
 */
export function serializeAssetListParams(
  input: Partial<AssetListQueryInput> | null | undefined,
): SerializedAssetListParams {
  const source = input ?? {}
  const params: SerializedAssetListParams = serializeAssetFilterParams(source)
  const explicitSort = parseAssetColumnSort(source.sort ?? null)

  if (explicitSort) {
    params.sort = explicitSort
    params.order =
      parseAssetSortOrder(source.order ?? null) ??
      defaultAssetSortOrder(explicitSort)
  } else if (hasEffectiveAssetSearch(source.search)) {
    params.sort = 'relevance'
  }

  if (
    source.page !== undefined &&
    Number.isSafeInteger(source.page) &&
    source.page > 1
  ) {
    params.page = source.page
  }

  return params
}
