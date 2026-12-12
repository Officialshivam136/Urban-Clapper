import { describe, expect, it } from 'vitest'
import { formatLocation, isNearby, parseLocation } from '@/lib/location'

const shop = { lat: 26.8467, lng: 80.9462 }
const north = (km: number) => ({ lat: shop.lat + km / 111.2, lng: shop.lng })

describe('the shopper location cookie', () => {
  it('reads back what was stored', () => {
    expect(parseLocation(formatLocation(shop))).toEqual(shop)
  })
  it('treats a missing or broken value as no location', () => {
    for (const bad of [undefined, '', '26.8', 'a,b', '200,80', '26,500', '1,2,3', ',']) expect(parseLocation(bad), String(bad)).toBeNull()
  })
})

describe('isNearby', () => {
  it('means within 5 km of the shop', () => {
    expect(isNearby(north(4.9), shop)).toBe(true)
    expect(isNearby(north(5.1), shop)).toBe(false)
  })
})
