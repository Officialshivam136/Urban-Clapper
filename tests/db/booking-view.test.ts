import { beforeEach, describe, expect, it } from 'vitest'
import { bookingsFor } from '@/lib/booking-view'
import { applyAction, createBooking, recordPayment } from '@/lib/bookings'
import { resetDb, seedListing, seedShop, seedShopper } from './helpers'

beforeEach(resetDb)

describe('bookingsFor', () => {
  it('returns only that shopper’s bookings, newest first', async () => {
    const shop = await seedShop()
    const listing = await seedListing(shop.id, { sizes: { M: 'available', L: 'available', XL: 'available' } })
    const me = await seedShopper()
    await createBooking({ shopperId: me, listingId: listing.id, size: 'M', mode: 'pickup' })
    await createBooking({ shopperId: await seedShopper(), listingId: listing.id, size: 'L', mode: 'pickup' })
    await createBooking({ shopperId: me, listingId: listing.id, size: 'XL', mode: 'pickup' })
    expect((await bookingsFor(me)).map(b => b.size)).toEqual(['XL', 'M'])
  })

  it('shows the shop address and hold time only once confirmed', async () => {
    const shop = await seedShop()
    const listing = await seedListing(shop.id)
    const me = await seedShopper()
    const booking = await createBooking({ shopperId: me, listingId: listing.id, size: 'M', mode: 'pickup' })
    const view = async () => (await bookingsFor(me))[0]

    expect(await view()).toMatchObject({ status: 'pending_payment', title: 'Woollen sweater', shopName: 'Sharma Garments', balance: 700 })
    for (const key of ['address', 'mapUrl', 'holdUntil']) expect(await view()).not.toHaveProperty(key)
    await recordPayment(booking.id, 'x')
    expect(await view()).not.toHaveProperty('address')
    await applyAction(booking.id, 'shop_yes')
    expect(await view()).toMatchObject({ address: 'Main Market', mapUrl: expect.stringContaining('maps'), holdUntil: expect.any(String) })
    await applyAction(booking.id, 'cancel')
    expect(await view()).not.toHaveProperty('address')
    expect(await view()).toMatchObject({ refund: 'refund_due' })
  })
})
