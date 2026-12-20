import { afterEach, describe, expect, it, vi } from 'vitest'
import { KSA_BOUNDARY_BOUNDS } from '@/shared/validation/ksa-bounds'
import mapConfigSource from './map.ts?raw'
import {
  KSA_INITIAL_BOUNDS,
  loadMapConfig,
  MapConfigError,
  resolveMapConfig,
} from './map'

const TILE_URL = 'https://tiles.example.test/{z}/{x}/{y}.png'
const TILE_ATTRIBUTION = '&copy; Example Tiles'

describe('map configuration', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('exposes the KSA initial bounds from shared validation', () => {
    expect(KSA_INITIAL_BOUNDS).toEqual([
      [KSA_BOUNDARY_BOUNDS.minLatitude, KSA_BOUNDARY_BOUNDS.minLongitude],
      [KSA_BOUNDARY_BOUNDS.maxLatitude, KSA_BOUNDARY_BOUNDS.maxLongitude],
    ])
    expect(KSA_INITIAL_BOUNDS).toEqual([
      [16.0, 34.4],
      [32.3, 56.0],
    ])
  })

  it('validates, trims, and freezes the configured tile URL and attribution', () => {
    const config = resolveMapConfig({
      tileUrl: `  ${TILE_URL}  `,
      tileAttribution: '  &copy; Example  ',
    })

    expect(config).toEqual({
      tileUrl: TILE_URL,
      tileAttribution: '&copy; Example',
    })
    expect(Object.isFrozen(config)).toBe(true)
  })

  it('defaults a missing or blank attribution to an empty string', () => {
    expect(resolveMapConfig({ tileUrl: TILE_URL }).tileAttribution).toBe('')
    expect(
      resolveMapConfig({ tileUrl: TILE_URL, tileAttribution: '   ' })
        .tileAttribution,
    ).toBe('')
  })

  it('throws a clear non-secret error naming VITE_TILE_URL when missing', () => {
    let error: unknown

    try {
      resolveMapConfig({
        tileUrl: '   ',
        tileAttribution: 'private-attribution-token',
      })
    } catch (caught) {
      error = caught
    }

    expect(error).toBeInstanceOf(MapConfigError)
    expect((error as Error).name).toBe('MapConfigError')
    expect((error as Error).message).toContain('VITE_TILE_URL')
    expect((error as Error).message).not.toContain('private-attribution-token')
    expect((error as Error).message).not.toMatch(/https?:\/\//)
    expect(() => resolveMapConfig({})).toThrow(/VITE_TILE_URL/)
  })

  it('reads the approved Vite env variables at load time', () => {
    vi.stubEnv('VITE_TILE_URL', TILE_URL)
    vi.stubEnv('VITE_TILE_ATTRIBUTION', TILE_ATTRIBUTION)

    expect(loadMapConfig()).toEqual({
      tileUrl: TILE_URL,
      tileAttribution: TILE_ATTRIBUTION,
    })
  })

  it('fails loadMapConfig when VITE_TILE_URL is missing', () => {
    vi.stubEnv('VITE_TILE_URL', '')
    vi.stubEnv('VITE_TILE_ATTRIBUTION', TILE_ATTRIBUTION)

    expect(() => loadMapConfig()).toThrow(MapConfigError)
    expect(() => loadMapConfig()).toThrow(/VITE_TILE_URL/)
  })

  it('never hard-codes a tile host in the map config module', () => {
    expect(mapConfigSource).not.toMatch(/https?:\/\//)
    expect(mapConfigSource).not.toMatch(/openstreetmap/i)
  })
})
