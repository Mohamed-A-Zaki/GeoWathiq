/** The three asset statuses (PRD-014); the API owns the values. */
export type AssetStatus = 'good' | 'needs_maintenance' | 'out_of_service'

/** An asset location as `{ lat, lng }` (PRD-021). */
export interface AssetLocation {
  lat: number
  lng: number
}

/** An asset as returned by the details and mutation endpoints (PRD-013). */
export interface Asset {
  id: string
  assetNumber: string
  name: string
  categoryId: string
  status: AssetStatus
  location: AssetLocation
  photoPath: string
  photoUrl: string
  notes: string | null
  createdByUserId: string
  createdAt: string
  updatedAt: string
}

/** A list row adds the joined category name (PRD-022, TASK-023). */
export interface AssetListItem extends Asset {
  categoryName: string
}

/** The sortable asset fields (PRD-022, TASK-023). */
export type AssetSortField = 'assetNumber' | 'name' | 'createdAt'

/** The allowed sort directions (TASK-023). */
export type AssetSortOrder = 'asc' | 'desc'

/** The shared search and filters for the list and the map (PRD-022, PRD-026). */
export interface AssetFilterParams {
  search?: string
  categoryId?: string
  status?: AssetStatus
}

/** The asset list query: filters plus pagination and sorting (TASK-023). */
export interface AssetListParams extends AssetFilterParams {
  page?: number
  pageSize?: number
  sort?: AssetSortField
  order?: AssetSortOrder
}

/** One page of assets matching the search and filters (TASK-023). */
export interface AssetListResult {
  items: AssetListItem[]
  total: number
  page: number
  pageSize: number
}

/** A lightweight map point with only the marker fields (PRD-024, TASK-023). */
export interface AssetMapPoint {
  id: string
  assetNumber: string
  name: string
  status: AssetStatus
  lat: number
  lng: number
}

/** An existing asset within 50 metres of a point (PRD-034, TASK-024). */
export interface NearbyAsset {
  id: string
  assetNumber: string
  name: string
  status: AssetStatus
  distanceMeters: number
}

/** The nearby-check coordinates and an optional asset to omit (PRD-034). */
export interface NearbyAssetParams {
  lat: number
  lng: number
  excludeId?: string
}

/** The fields the form sends when creating an asset (PRD-013, PRD-020). */
export interface CreateAssetPayload {
  name: string
  categoryId: string
  status?: AssetStatus
  location: AssetLocation
  notes?: string | null
  photo: File
}

/** The fields the form sends when editing an asset; the photo is optional. */
export interface UpdateAssetPayload {
  name?: string
  categoryId?: string
  status?: AssetStatus
  location?: AssetLocation
  notes?: string | null
  photo?: File
}
