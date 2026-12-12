import { beforeEach, describe, expect, it } from 'vitest'
import { createBooking, recordPayment } from '@/lib/bookings'
import { actOnBooking, shopBookings, shopStats } from '@/lib/seller'
import { db, must } from '@/lib/db'
import { resetDb, seedListing, seedShop, seedShopper } from './helpers'

beforeEach(resetDb)
const MINE = '+919999900001'

async function booked(shopPhone: string, mode: 'pickup' | 'delivery' = 'pickup') {
  const shop = await seedShop({ whatsapp_number: shopPhone, delivers: true, delivery_radius_km: 5 })
  const listing = await seedListing(shop.id)
  const b = await createBooking({ shopperId: await seedShopper(), listingId: listing.id, size: 'M', mode, address: 'House 4' })
  return { shop, listing, id: b.id, pay: () => recordPayment(b.id, `upi_${b.id}`) }
}

describe('a shopkeeper with bookings', () => {
  it('sees only paid bookings of their own shop, with the address only once confirmed', async () => {
    const mine = await booked(MINE, 'delivery')
    const theirs = await booked('+919999900002')
    await theirs.pay()
    expect(await shopBookings(MINE)).toEqual([])
    await mine.pay()
    const [row, ...rest] = await shopBookings(MINE)
    expect(rest).toEqual([])
    expect(row).toMatchObject({ id: mine.id, status: 'awaiting_shop', delivery_address: null, title: 'Woollen sweater' })
    expect(Object.keys(row)).not.toContain('shoppers')
    await actOnBooking(MINE, mine.id, 'shop_yes')
    expect((await shopBookings(MINE))[0].delivery_address).toBe('House 4')
  })

  it('says yes, then closes the sale', async () => {
    const mine = await booked(MINE)
    await mine.pay()
    await actOnBooking(MINE, mine.id, 'shop_yes')
    await actOnBooking(MINE, mine.id, 'picked_up')
    expect(await shopBookings(MINE)).toEqual([])
  })

  it('cannot answer for another shop, or cancel', async () => {
    await seedShop({ whatsapp_number: MINE })
    const theirs = await booked('+919999900002')
    await theirs.pay()
    await expect(actOnBooking(MINE, theirs.id, 'shop_no')).rejects.toThrow('NOT_YOURS')
    await expect(actOnBooking('+919999900002', theirs.id, 'cancel')).rejects.toThrow('NOT_YOURS')
  })

  it('counts views and bookings of the last 30 days, and what is owed', async () => {
    const mine = await booked(MINE)
    await mine.pay()
    await actOnBooking(MINE, mine.id, 'shop_yes')
    await actOnBooking(MINE, mine.id, 'picked_up')
    const old = new Date(Date.now() - 40 * 86_400_000).toISOString()
    await must(db().from('events').insert([
      ...[1, 2].map(() => ({ type: 'listing_view', shop_id: mine.shop.id, created_at: new Date().toISOString() })),
      { type: 'listing_view', shop_id: mine.shop.id, created_at: old },
    ]).select())
    expect(await shopStats(MINE)).toEqual({ views: 2, bookings: 1, sales: 1, owed: 79, paid: 0 })
  })
})
