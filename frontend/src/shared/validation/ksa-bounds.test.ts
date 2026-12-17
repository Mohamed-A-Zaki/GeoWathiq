import { describe, expect, it } from 'vitest'
import {
  KSA_BOUNDARY_BOUNDS,
  KSA_BOUNDARY_GEOJSON,
  KSA_BOUNDARY_POLYGON,
  isPointInsideKsa,
} from './ksa-bounds'

describe('frontend Saudi Arabia boundary check', () => {
  it.each([
    ['Riyadh', 24.7136, 46.6753],
    ['Jeddah', 21.4858, 39.1925],
    ['Dammam', 26.4207, 50.0888],
    ['Medina', 24.4686, 39.6142],
    ['Mecca', 21.3891, 39.8579],
    ['Abha', 18.2164, 42.5053],
    ['Tabuk', 28.3835, 36.5662],
    ['Hail', 27.5219, 41.6907],
    ['Najran', 17.4917, 44.1322],
    ['Arar', 30.9754, 41.0381],
  ])('accepts %s inside the boundary polygon', (_name, latitude, longitude) => {
    expect(isPointInsideKsa(latitude, longitude)).toBe(true)
  })

  it.each([
    ['Doha', 25.2854, 51.531],
    ['Dubai', 25.2048, 55.2708],
    ['Abu Dhabi', 24.4539, 54.3773],
    ['Kuwait City', 29.3759, 47.9774],
    ['Manama', 26.2285, 50.586],
    ['Muscat', 23.588, 58.3829],
    ['Sanaa', 15.3694, 44.191],
    ['Amman', 31.9454, 35.9284],
    ['Cairo', 30.0444, 31.2357],
    ['Baghdad', 33.3152, 44.3661],
    ['Damascus', 33.5138, 36.2765],
    ['Red Sea', 20.0, 38.0],
    ['Gulf', 27.0, 51.5],
    ['Mediterranean Sea', 32.0, 34.5],
    ['West of bounding box', 28.0, 34.0],
    ['East of bounding box', 22.0, 56.5],
    ['South of bounding box', 15.5, 45.0],
    ['North of bounding box', 32.5, 45.0],
  ])(
    'rejects %s outside the boundary polygon',
    (_name, latitude, longitude) => {
      expect(isPointInsideKsa(latitude, longitude)).toBe(false)
    },
  )

  it.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'rejects non-finite latitude %p',
    (latitude) => {
      expect(isPointInsideKsa(latitude, 46.6753)).toBe(false)
      expect(isPointInsideKsa(24.7136, latitude)).toBe(false)
    },
  )

  it('exposes the approved bounding box and closed polygon GeoJSON', () => {
    expect(KSA_BOUNDARY_BOUNDS).toEqual({
      minLatitude: 16.0,
      maxLatitude: 32.3,
      minLongitude: 34.4,
      maxLongitude: 56.0,
    })
    expect(KSA_BOUNDARY_POLYGON.length).toBeGreaterThan(3)
    expect(KSA_BOUNDARY_POLYGON[0]).toEqual(
      KSA_BOUNDARY_POLYGON[KSA_BOUNDARY_POLYGON.length - 1],
    )
    expect(KSA_BOUNDARY_GEOJSON.geometry.type).toBe('Polygon')
    expect(KSA_BOUNDARY_GEOJSON.properties.iso).toBe('SAU')
  })
})
