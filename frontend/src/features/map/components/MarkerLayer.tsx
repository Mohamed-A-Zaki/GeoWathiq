import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import type { AssetMapPoint } from '@/features/assets'
import { useMarkerClusterGroup } from '../lib/cluster'
import { getStatusMarkerDefinition } from '../lib/markers'

export interface MarkerLayerProps {
  assets: readonly AssetMapPoint[]
  /** Called with the selected asset id; the layer stays strictly read-only. */
  onSelect: (assetId: string) => void
  /** Highlighted marker id; the marker stays highlighted across cluster expansion. */
  selectedAssetId?: string | null
}

/**
 * Clustered, read-only status markers for the map canvas (How step 4). The
 * Leaflet marker-cluster lifecycle lives in `cluster.ts`; this component
 * supplies localized labels and selection handling.
 */
export function MarkerLayer({
  assets,
  onSelect,
  selectedAssetId = null,
}: MarkerLayerProps) {
  const { t, i18n } = useTranslation('map')
  const language = i18n.resolvedLanguage ?? i18n.language

  const getMarkerLabel = useCallback(
    (asset: AssetMapPoint) => {
      const statusLabel = t(getStatusMarkerDefinition(asset.status).labelKey)
      return t('marker.label', {
        number: asset.assetNumber,
        name: asset.name,
        status: statusLabel,
      })
    },
    [t],
  )

  const getClusterLabel = useCallback(
    (count: number) => t('marker.clusterLabel', { count }),
    [t],
  )

  useMarkerClusterGroup({
    assets,
    language,
    getMarkerLabel,
    getClusterLabel,
    onSelect,
    selectedAssetId,
  })

  return null
}
