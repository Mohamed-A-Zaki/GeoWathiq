/**
 * The three asset statuses (PRD-014), in display order, with the shared
 * translation keys used by the filter bar, the list, and the map. Values match
 * the API enum (DB-005).
 */
export const ASSET_STATUS_VALUES = [
  'good',
  'needs_maintenance',
  'out_of_service',
] as const

export type AssetStatusValue = (typeof ASSET_STATUS_VALUES)[number]

export interface AssetStatusOption {
  value: AssetStatusValue
  labelKey: string
}

export const ASSET_STATUS_OPTIONS: readonly AssetStatusOption[] = [
  { value: 'good', labelKey: 'filters.status.good' },
  { value: 'needs_maintenance', labelKey: 'filters.status.needsMaintenance' },
  { value: 'out_of_service', labelKey: 'filters.status.outOfService' },
]
