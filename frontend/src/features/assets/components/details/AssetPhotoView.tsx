import { Camera } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatAssetNumber } from '@/shared/i18n/formatters'
import { resolveAssetPhotoUrl } from '../../lib/photo-url'
import type { Asset } from '../../types'

export interface AssetPhotoViewProps {
  asset: Asset
}

/**
 * Read-only asset photo (TASK-055, DS-045). A missing photo or a failed image
 * load renders the clear no-photo state; no upload or remove controls exist.
 */
export function AssetPhotoView({ asset }: AssetPhotoViewProps) {
  const { t } = useTranslation('asset-details')
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const src = resolveAssetPhotoUrl(asset.photoUrl, asset.updatedAt)

  if (!src || failedSrc === src) {
    return (
      <div
        className="asset-form__photo-drop asset-details__photo-empty"
        data-testid="asset-photo-empty"
      >
        <Camera aria-hidden="true" />
        <strong>{t('photo.noPhoto')}</strong>
      </div>
    )
  }

  return (
    <div className="asset-form__photo-preview asset-details__photo-preview">
      <img
        className="asset-details__photo-img"
        src={src}
        alt={t('photo.alt', {
          number: formatAssetNumber(asset.assetNumber),
          name: asset.name,
        })}
        onError={() => setFailedSrc(src)}
      />
    </div>
  )
}
