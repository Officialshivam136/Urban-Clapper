import { describe, expect, it } from 'vitest'
import { distanceKm, parseSearchParams, farFromMarket } from '@/lib/browse'

const centre = { lat: Number(process.env.MARKET_LAT), lng: Number(process.env.MARKET_LNG) }

describe('farFromMarket', () => {
  const market = { lat: 26.8467, lng: 80.9462 }
  it('gives the distance only when a located shopper is beyond the widest radius', () => {
    expect(farFromMarket({ lat: 27.1167, lng: 80.9462, fromMarketCentre: false }, market)).toBe(30)
    expect(farFromMarket({ lat: 26.8512, lng: 80.9462, fromMarketCentre: false }, market)).toBeUndefined()
    expect(farFromMarket({ ...market, fromMarketCentre: true }, market)).toBeUndefined()
  })
})

describe('parseSearchParams', () => {
  it('uses the market centre when there is no location', () => {
    expect(parseSearchParams({})).toEqual({ ...centre, radiusKm: 3, fromMarketCentre: true })
    expect(parseSearchParams({ lat: '26.9' })).toMatchObject({ ...centre, fromMarketCentre: true })
    expect(parseSearchParams({ lat: 'x', lng: '80' })).toMatchObject({ fromMarketCentre: true })
    expect(parseSearchParams({ lat: '200', lng: '80' })).toMatchObject({ fromMarketCentre: true })
  })
  it('keeps a real location', () => {
    expect(parseSearchParams({ lat: '26.9', lng: '81' })).toMatchObject({ lat: 26.9, lng: 81, fromMarketCentre: false })
  })
  it('clamps the radius to 1..10 and defaults to 3', () => {
    expect([undefined, '', 'abc', '0', '25', '5'].map(radius => parseSearchParams({ radius }).radiusKm))
      .toEqual([3, 3, 3, 1, 10, 5])
  })
  it('drops unknown filter values and non-numbers', () => {
    const query = parseSearchParams({ category: 'hats', audience: 'men', colour: 'wine', size: 'HUGE', min: 'cheap', max: '-5' })
    expect(query).toEqual({ ...centre, radiusKm: 3, fromMarketCentre: true, audience: 'men' })
  })
  it('swaps min and max when reversed', () => {
    expect(parseSearchParams({ min: '900', max: '200' })).toMatchObject({ min: 200, max: 900 })
  })
})

describe('distanceKm', () => {
  it('measures straight-line distance', () => {
    expect(distanceKm(centre, { lat: centre.lat + 0.01, lng: centre.lng })).toBeCloseTo(1.11, 1)
  })
})
