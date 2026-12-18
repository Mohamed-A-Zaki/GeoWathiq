import { describe, expect, it } from 'vitest'
import * as assetsFeature from '../index'

describe('assets public entry', () => {
  it('exposes every asset hook through the feature index', () => {
    expect(assetsFeature.useAssets).toBeTypeOf('function')
    expect(assetsFeature.useAsset).toBeTypeOf('function')
    expect(assetsFeature.useCreateAsset).toBeTypeOf('function')
    expect(assetsFeature.useUpdateAsset).toBeTypeOf('function')
    expect(assetsFeature.useUpdateAssetPhoto).toBeTypeOf('function')
    expect(assetsFeature.useRemoveAssetPhoto).toBeTypeOf('function')
    expect(assetsFeature.useDeleteAsset).toBeTypeOf('function')
    expect(assetsFeature.useMapAssets).toBeTypeOf('function')
    expect(assetsFeature.useNearbyAssets).toBeTypeOf('function')
  })
})
