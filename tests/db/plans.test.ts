import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { applyAction, createBooking, recordPayment } from '@/lib/bookings'
import { listingSchema, publishListing } from '@/lib/listings'
import { payoutsOwed } from '@/lib/payouts'
import { activatePlan, listPlans, savePlan, shopUsage } from '@/lib/plans'
import { resetDb, seedListing, seedShop, seedShopper, daysAgo } from './helpers'
import { db, must } from '@/lib/db'

beforeEach(resetDb)
const FREE = { price_monthly: 0, piece_limit: 30, commission_percent: 20 }
afterEach(() => savePlan('free', FREE))

const piece = (shopId: string) => listingSchema.parse({
  shopId, title: 'Sweater', item_type: 'sweater', audience: 'men', colour: 'maroon',
  price: '799', sizes: ['M'], imagePath: '11111111-1111-4111-8111-111111111111.jpg',
})

async function sell(shopId: string) {
  const listing = await seedListing(shopId)
  const b = await createBooking({ shopperId: await seedShopper(), listingId: listing.id, size: 'M', mode: 'pickup' })
  await recordPayment(b.id, `upi_${b.id}`)
  await applyAction(b.id, 'shop_yes')
  await applyAction(b.id, 'picked_up')
}

describe('plans', () => {
  it('starts every shop on Free', async () => {
    const shop = await seedShop()
    expect(await shopUsage(shop.id)).toMatchObject({ plan: { id: 'free', piece_limit: 30, commission_percent: 20 }, used: 0, until: null })
    expect((await listPlans()).map(p => p.id)).toEqual(['free', 'pro'])
  })

  it('stops a shop at its piece limit, and counts neither sold nor removed pieces', async () => {
    await savePlan('free', { ...FREE, piece_limit: 2 })
    const shop = await seedShop()
    await seedListing(shop.id, { sizes: { M: 'sold' } })
    await seedListing(shop.id, { status: 'removed' })
    await publishListing(piece(shop.id))
    await publishListing(piece(shop.id))
    await expect(publishListing(piece(shop.id))).rejects.toThrow('PLAN_LIMIT')
    expect((await shopUsage(shop.id)).used).toBe(2)
  })

  it('lifts the limit for a paid plan until it runs out', async () => {
    await savePlan('free', { ...FREE, piece_limit: 1 })
    const shop = await seedShop()
    await publishListing(piece(shop.id))
    await activatePlan({ shopId: shop.id, plan: 'pro', months: 1, amount: 499, reference: 'sub_1' })
    await publishListing(piece(shop.id))
    await must(db().from('shops').update({ plan_until: daysAgo(1) }).eq('id', shop.id).select())
    expect((await shopUsage(shop.id)).plan.id).toBe('free')
    await expect(publishListing(piece(shop.id))).rejects.toThrow('PLAN_LIMIT')
  })

  it('adds a renewal to the time already paid, and takes one payment reference once', async () => {
    const shop = await seedShop()
    const buy = (reference: string) => activatePlan({ shopId: shop.id, plan: 'pro', months: 1, amount: 499, reference })
    await buy('sub_1')
    await buy('sub_2')
    const days = (Date.parse((await shopUsage(shop.id)).until!) - Date.now()) / 86_400_000
    expect(days).toBeGreaterThan(55)
    await expect(buy('SUB_2 ')).rejects.toThrow()
  })

  it('takes commission by the plan the shop was on when the shopper paid', async () => {
    const free = await seedShop({ name: 'A Free' })
    const pro = await seedShop({ name: 'B Pro' })
    await activatePlan({ shopId: pro.id, plan: 'pro', months: 1, amount: 499, reference: 'sub_1' })
    await sell(free.id)
    await sell(pro.id)
    await savePlan('free', { ...FREE, commission_percent: 50 })
    expect((await payoutsOwed()).map(o => o.amount)).toEqual([79, 99])
  })
})
