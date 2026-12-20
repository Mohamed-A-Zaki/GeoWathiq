export { AssetsPage } from './pages/assets-page'
export { AssetFormPage } from './pages/asset-form-page'
export { useAssets, fetchAssets } from './api/asset-queries'
export type {
  AssetRegistryCategory,
  AssetRegistryItem,
  AssetRegistryListParams,
  AssetRegistryListResult,
  AssetRegistryMeta,
  UseAssetsOptions,
} from './api/asset-queries'
export { useAsset } from './api/useAsset'
export {
  useCreateAsset,
  useRemoveAssetPhoto,
  useUpdateAsset,
  useUpdateAssetPhoto,
} from './api/asset-mutations'
export { useDeleteAsset } from './api/useDeleteAsset'
export { useMapAssets } from './api/useMapAssets'
export { useNearbyAssets } from './api/nearby-assets'
export { resolveAssetPhotoUrl } from './lib/photo-url'
export type {
  Asset,
  AssetFilterParams,
  AssetFormField,
  AssetListItem,
  AssetListParams,
  AssetListResult,
  AssetLocation,
  AssetMapPoint,
  AssetPhotoPayload,
  AssetSortField,
  AssetSortOrder,
  AssetStatus,
  CreateAssetPayload,
  NearbyAsset,
  NearbyAssetParams,
  UpdateAssetPayload,
} from './types'
