import { beforeEach, describe, expect, it } from 'vitest'
import { db, must } from '@/lib/db'
import { MARKET, anonClient, daysAgo, north, resetDb, seedListing, seedShop } from './helpers'

const params = { p_lat: MARKET.lat, p_lng: MARKET.lng, p_radius_km: 3 }
const search = (extra: Record<string, unknown> = {}) =>
  must(db().rpc('search_listings', { ...params, ...extra })) as Promise<{ distance_km: number; listing_id: string }[]>

beforeEach(resetDb)

describe('search_listings', () => {
  it('returns live shops within the radius, nearest first', async () => {
    for (const km of [2, 5, 0.5]) await seedListing((await seedShop(north(km))).id)
    const rows = await search()
    expect(rows.map(r => Math.round(r.distance_km * 10) / 10)).toEqual([0.5, 2])
  })

  it('hides pending and paused shops, draft and removed listings', async () => {
    await seedListing((await seedShop({ status: 'pending' })).id)
    await seedListing((await seedShop({ status: 'paused' })).id)
    const shop = await seedShop()
    await seedListing(shop.id, { status: 'draft' })
    await seedListing(shop.id, { status: 'removed' })
    expect(await search()).toEqual([])
  })

  it('hides listings with no available size', async () => {
    await seedListing((await seedShop()).id, { sizes: { M: 'held', L: 'sold' } })
    expect(await search()).toEqual([])
  })

  it('hides listings not confirmed for 14 days', async () => {
    const shop = await seedShop()
    await seedListing(shop.id, { last_confirmed_at: daysAgo(15) })
    expect(await search()).toEqual([])
    await seedListing(shop.id, { last_confirmed_at: daysAgo(13) })
    expect(await search()).toHaveLength(1)
  })

  it('with a size filter requires that size to be available', async () => {
    await seedListing((await seedShop()).id, { sizes: { M: 'sold', L: 'available' } })
    expect(await search({ p_size: 'M' })).toEqual([])
    expect(await search({ p_size: 'L' })).toHaveLength(1)
  })

  it('filters by category, audience, colour and price', async () => {
    await seedListing((await seedShop()).id)
    expect(await search({ p_category: 'winter_wear', p_audience: 'men', p_colour: 'maroon', p_min: 700, p_max: 800 })).toHaveLength(1)
    for (const miss of [{ p_category: 'ethnic' }, { p_audience: 'kids' }, { p_colour: 'blue' }, { p_min: 800 }, { p_max: 700 }]) {
      expect(await search(miss)).toEqual([])
    }
  })

  it('blocks anonymous access', async () => {
    await seedListing((await seedShop()).id)
    const { data } = await anonClient().from('shops').select('*')
    expect(data ?? []).toHaveLength(0)
    const rpc = await anonClient().rpc('search_listings', params)
    expect(rpc.error).not.toBeNull()
  })
})
