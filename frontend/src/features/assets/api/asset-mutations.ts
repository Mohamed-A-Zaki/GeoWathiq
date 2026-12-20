import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/shared/lib/api/client'
import { ApiError } from '@/shared/types/api'
import { invalidateAssetViews } from './assets.invalidation'
import type {
  Asset,
  AssetFormField,
  AssetLocation,
  AssetPhotoPayload,
  AssetStatus,
  CreateAssetPayload,
  UpdateAssetPayload,
} from '../types'

/** The category summary embedded in every API asset response (PRD-013). */
export interface AssetCategorySummaryDto {
  id: string
  nameAr: string
  nameEn: string
}

/** The API location shape uses `latitude`/`longitude` (PRD-021). */
export interface AssetLocationDto {
  latitude: number
  longitude: number
}

/** The direct asset body returned by every asset endpoint (PRD-013). */
export interface AssetResponseDto {
  id: string
  assetNumber: string
  name: string
  category: AssetCategorySummaryDto
  status: AssetStatus
  location: AssetLocationDto
  photoUrl: string | null
  notes: string | null
  createdByUserId: string
  createdAt: string
  updatedAt: string
}

const MULTIPART_CONFIG = {
  headers: { 'Content-Type': 'multipart/form-data' },
} as const

/** Converts the frontend `{ lat, lng }` location into the API DTO shape. */
export function toAssetLocationDto(location: AssetLocation): AssetLocationDto {
  return { latitude: location.lat, longitude: location.lng }
}

/**
 * Normalizes one direct API asset response (no `{ asset }` envelope) into the
 * frontend `Asset` shape used by the form, list, map, and details panel.
 */
export function normalizeAssetResponse(dto: AssetResponseDto): Asset {
  return {
    id: dto.id,
    assetNumber: dto.assetNumber,
    name: dto.name,
    categoryId: dto.category.id,
    status: dto.status,
    location: {
      lat: dto.location.latitude,
      lng: dto.location.longitude,
    },
    photoUrl: dto.photoUrl ?? null,
    notes: dto.notes ?? null,
    createdByUserId: dto.createdByUserId,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
  }
}

function toCreateFormData(payload: CreateAssetPayload): FormData {
  const formData = new FormData()
  formData.append('name', payload.name)
  formData.append('categoryId', payload.categoryId)
  formData.append('status', payload.status ?? 'good')
  formData.append(
    'location',
    JSON.stringify(toAssetLocationDto(payload.location)),
  )
  // The API normalizes a blank multipart notes field to `null` (TASK-013).
  formData.append('notes', payload.notes ?? '')
  if (payload.photo) {
    formData.append('photo', payload.photo)
  }
  return formData
}

function toCreateJsonBody(
  payload: CreateAssetPayload,
): Record<string, unknown> {
  const body: Record<string, unknown> = {
    name: payload.name,
    categoryId: payload.categoryId,
    location: toAssetLocationDto(payload.location),
  }
  if (payload.status !== undefined) {
    body.status = payload.status
  }
  if (payload.notes !== undefined && payload.notes !== null) {
    body.notes = payload.notes
  }
  return body
}

function toUpdateJsonBody(
  payload: UpdateAssetPayload,
): Record<string, unknown> {
  const body: Record<string, unknown> = {}
  if (payload.name !== undefined) {
    body.name = payload.name
  }
  if (payload.categoryId !== undefined) {
    body.categoryId = payload.categoryId
  }
  if (payload.status !== undefined) {
    body.status = payload.status
  }
  if (payload.location !== undefined) {
    body.location = toAssetLocationDto(payload.location)
  }
  if (payload.notes !== undefined) {
    body.notes = payload.notes
  }
  return body
}

/**
 * Creates an asset as JSON, or as multipart when an optional single photo is
 * selected (PRD-013, PRD-020, ARCH-038). The API returns the asset directly.
 */
export async function createAsset(payload: CreateAssetPayload): Promise<Asset> {
  const { data } = payload.photo
    ? await apiClient.post<AssetResponseDto>(
        '/assets',
        toCreateFormData(payload),
        MULTIPART_CONFIG,
      )
    : await apiClient.post<AssetResponseDto>(
        '/assets',
        toCreateJsonBody(payload),
      )

  return normalizeAssetResponse(data)
}

/**
 * Updates only the provided editable fields as JSON (PRD-013, PRD-038). The
 * photo is never part of this payload; it has its own endpoints below.
 */
export async function updateAsset(
  id: string,
  payload: UpdateAssetPayload,
): Promise<Asset> {
  const { data } = await apiClient.patch<AssetResponseDto>(
    `/assets/${id}`,
    toUpdateJsonBody(payload),
  )

  return normalizeAssetResponse(data)
}

/** Attaches or replaces the single asset photo as multipart (PRD-020). */
export async function updateAssetPhoto(
  id: string,
  photo: File,
): Promise<Asset> {
  const formData = new FormData()
  formData.append('photo', photo)
  const { data } = await apiClient.post<AssetResponseDto>(
    `/assets/${id}/photo`,
    formData,
    MULTIPART_CONFIG,
  )

  return normalizeAssetResponse(data)
}

/** Removes the asset photo and its stored file (PRD-020). */
export async function removeAssetPhoto(id: string): Promise<void> {
  await apiClient.delete(`/assets/${id}/photo`)
}

const ASSET_FORM_FIELDS: readonly AssetFormField[] = [
  'name',
  'categoryId',
  'status',
  'location',
  'photo',
  'notes',
]

/**
 * Maps a server validation `field` path such as `location.latitude` or
 * `categoryId` to the form field that displays the inline error.
 */
export function mapAssetDetailField(field: string): AssetFormField | null {
  const root = field.split(/[.[\]]/)[0]

  if (root === 'category') {
    return 'categoryId'
  }

  return (ASSET_FORM_FIELDS as readonly string[]).includes(root)
    ? (root as AssetFormField)
    : null
}

/** True for a 401 response that must send the user back to `/login`. */
export function isAssetUnauthorizedError(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    (error.status === 401 || error.code === 'UNAUTHORIZED')
  )
}

/** True for a 403 response that must show the localized not-authorized view. */
export function isAssetForbiddenError(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    (error.status === 403 ||
      error.code === 'FORBIDDEN' ||
      error.code === 'NOT_AUTHORIZED')
  )
}

/** True for a missing or soft-deleted asset on the edit route. */
export function isAssetNotFoundError(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    (error.status === 404 || error.code === 'ASSET_NOT_FOUND')
  )
}

/** Creates an asset and refreshes every asset view and the dashboard. */
export function useCreateAsset() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createAsset,
    onSuccess: (asset) => {
      invalidateAssetViews(queryClient, asset.id)
    },
  })
}

/** Updates an asset as JSON and refreshes every asset view and the dashboard. */
export function useUpdateAsset() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, ...payload }: UpdateAssetPayload & { id: string }) =>
      updateAsset(id, payload),
    onSuccess: (asset) => {
      invalidateAssetViews(queryClient, asset.id)
    },
  })
}

/** Attaches or replaces one asset photo and refreshes asset views. */
export function useUpdateAssetPhoto() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, photo }: AssetPhotoPayload) =>
      updateAssetPhoto(id, photo),
    onSuccess: (asset) => {
      invalidateAssetViews(queryClient, asset.id)
    },
  })
}

/** Removes one asset photo and refreshes asset views. */
export function useRemoveAssetPhoto() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => removeAssetPhoto(id),
    onSuccess: (_data, id) => {
      invalidateAssetViews(queryClient, id)
    },
  })
}
