import { beforeEach, describe, expect, it } from 'vitest'
import { confirmShopListings, loadMetricRows } from '@/lib/dashboard'
import { db, must } from '@/lib/db'
import { daysAgo, resetDb, seedListing, seedShop } from './helpers'

beforeEach(resetDb)

describe('loadMetricRows', () => {
  it('reads past the 1000-row page limit', async () => {
    await must(db().from('events').insert(Array.from({ length: 1201 }, () => ({ type: 'search' }))).select('id').limit(1))
    expect((await loadMetricRows()).events).toHaveLength(1201)
  })
})

describe('confirmShopListings', () => {
  it('refreshes only that shop’s live listings', async () => {
    const mine = await seedShop()
    const other = await seedShop()
    const old = daysAgo(12)
    await seedListing(mine.id, { last_confirmed_at: old })
    await seedListing(other.id, { last_confirmed_at: old })
    await confirmShopListings(mine.id)
    const rows = await must<{ shop_id: string; last_confirmed_at: string }[]>(db().from('listings').select('shop_id, last_confirmed_at'))
    const age = (id: string) => Date.now() - Date.parse(rows.find(r => r.shop_id === id)!.last_confirmed_at)
    expect(age(mine.id)).toBeLessThan(60_000)
    expect(age(other.id)).toBeGreaterThan(11 * 86_400_000)
  })
})
