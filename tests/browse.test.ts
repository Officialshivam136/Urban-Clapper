import { describe, expect, it } from 'vitest'
import { distanceKm, parseSearchParams } from '@/lib/browse'

const here = { lat: 26.8467, lng: 80.9462 }

describe('parseSearchParams', () => {
  it('searches around the shopper’s own location, never one from the address bar', () => {
    expect(parseSearchParams({ lat: '10', lng: '20' }, here)).toEqual({ ...here, radiusKm: 3 })
  })
  it('clamps the radius to 1..5 and defaults to 3', () => {
    expect([undefined, '', 'abc', '0', '25', '4'].map(radius => parseSearchParams({ radius }, here).radiusKm))
      .toEqual([3, 3, 3, 1, 5, 4])
  })
})

describe('distanceKm', () => {
  it('measures straight-line distance', () => {
    expect(distanceKm(here, { lat: here.lat + 0.01, lng: here.lng })).toBeCloseTo(1.11, 1)
  })
})
