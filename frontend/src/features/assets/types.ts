/** The three asset statuses (PRD-014); the API owns the values. */
export type AssetStatus = 'good' | 'needs_maintenance' | 'out_of_service'

/** An asset location as `{ lat, lng }` (PRD-021). */
export interface AssetLocation {
  lat: number
  lng: number
}

/**
 * An asset as returned by the details and mutation endpoints (PRD-013),
 * normalized from the API category summary and `latitude`/`longitude`
 * location into the frontend `categoryId` and `{ lat, lng }` shapes.
 */
export interface Asset {
  id: string
  assetNumber: string
  name: string
  categoryId: string
  status: AssetStatus
  location: AssetLocation
  /** Legacy storage path kept optional for existing list/map fixtures. */
  photoPath?: string | null
  photoUrl: string | null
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

/**
 * The fields the form sends when creating an asset (PRD-013, PRD-020). The
 * photo is optional; when present the request is multipart, otherwise JSON.
 */
export interface CreateAssetPayload {
  name: string
  categoryId: string
  status?: AssetStatus
  location: AssetLocation
  notes?: string | null
  photo?: File | null
}

/**
 * The editable asset fields sent by `PATCH /assets/:id` (PRD-013, PRD-038).
 * Automatic fields (`assetNumber`, `createdAt`) are never part of the payload.
 */
export interface UpdateAssetPayload {
  name?: string
  categoryId?: string
  status?: AssetStatus
  location?: AssetLocation
  notes?: string | null
}

/** The new single photo attached or replaced through its own endpoint. */
export interface AssetPhotoPayload {
  id: string
  photo: File
}

/** The form fields that can receive localized validation errors. */
export type AssetFormField =
  'name' | 'categoryId' | 'status' | 'location' | 'photo' | 'notes'
