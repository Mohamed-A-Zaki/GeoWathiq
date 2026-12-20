import { describe, expect, it } from 'vitest'
import { resolveAssetPhotoUrl } from './photo-url'

const KEY = 'a'.repeat(64) + '.png'
const API_PHOTO_URL = `/api/v1/photos/${KEY}`
const VERSION = '2026-12-20T10:00:00.000Z'

describe('resolveAssetPhotoUrl', () => {
  it('does not double-prefix an API photo path with a same-origin base path', () => {
    expect(resolveAssetPhotoUrl(API_PHOTO_URL, VERSION, '/api/v1')).toBe(
      `${API_PHOTO_URL}?v=${encodeURIComponent(VERSION)}`,
    )
  })

  it('applies only the configured origin to an API photo path with a full base URL', () => {
    expect(
      resolveAssetPhotoUrl(
        API_PHOTO_URL,
        VERSION,
        'http://localhost:3000/api/v1',
      ),
    ).toBe(
      `http://localhost:3000${API_PHOTO_URL}?v=${encodeURIComponent(VERSION)}`,
    )
    expect(
      resolveAssetPhotoUrl(
        API_PHOTO_URL,
        undefined,
        'http://localhost:3000/api/v1/',
      ),
    ).toBe(`http://localhost:3000${API_PHOTO_URL}`)
  })

  it('prefixes relative photo paths with the configured API base', () => {
    expect(
      resolveAssetPhotoUrl('/assets/asset-1/photo', VERSION, '/api/v1'),
    ).toBe(`/api/v1/assets/asset-1/photo?v=${encodeURIComponent(VERSION)}`)
    expect(
      resolveAssetPhotoUrl(
        'assets/asset-1/photo',
        undefined,
        'http://localhost:3000/api/v1',
      ),
    ).toBe('http://localhost:3000/api/v1/assets/asset-1/photo')
  })

  it('supports an origin-only base', () => {
    expect(
      resolveAssetPhotoUrl('/photos/key.png', 'v2', 'http://localhost:3000'),
    ).toBe('http://localhost:3000/photos/key.png?v=v2')
  })

  it('keeps absolute, data, and blob URLs unchanged', () => {
    expect(resolveAssetPhotoUrl('https://cdn.example/key.png', 'v1')).toBe(
      'https://cdn.example/key.png',
    )
    expect(resolveAssetPhotoUrl('data:image/png;base64,abc')).toBe(
      'data:image/png;base64,abc',
    )
    expect(resolveAssetPhotoUrl('blob:http://localhost/abc')).toBe(
      'blob:http://localhost/abc',
    )
  })

  it('appends the cache-busting version with the right query separator', () => {
    expect(
      resolveAssetPhotoUrl('/api/v1/photos/key.png', undefined, '/api/v1'),
    ).toBe('/api/v1/photos/key.png')
    expect(
      resolveAssetPhotoUrl(
        '/api/v1/photos/key.png?size=small',
        'v 1',
        '/api/v1',
      ),
    ).toBe('/api/v1/photos/key.png?size=small&v=v%201')
  })

  it('returns undefined for an empty or missing photo URL', () => {
    expect(resolveAssetPhotoUrl(null, VERSION, '/api/v1')).toBeUndefined()
    expect(resolveAssetPhotoUrl('', VERSION, '/api/v1')).toBeUndefined()
    expect(
      resolveAssetPhotoUrl(undefined, undefined, '/api/v1'),
    ).toBeUndefined()
  })
})
