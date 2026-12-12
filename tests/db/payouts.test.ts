import { beforeEach, describe, expect, it } from 'vitest'
import { applyAction, createBooking, recordPayment, type BookingAction } from '@/lib/bookings'
import { markPaidOut, payoutsOwed } from '@/lib/payouts'
import { resetDb, seedListing, seedShop, seedShopper } from './helpers'

beforeEach(resetDb)

describe('payouts', () => {
  it('owes the shop for completed, not-bought and no-show bookings only, once', async () => {
    const shop = await seedShop()
    const ends: (BookingAction | null)[] = ['picked_up', 'not_bought', 'shop_no', 'cancel', null]
    for (const end of ends) {
      const listing = await seedListing(shop.id)
      const b = await createBooking({ shopperId: await seedShopper(), listingId: listing.id, size: 'M', mode: 'pickup' })
      await recordPayment(b.id, `upi_${b.id}`)
      if (end === 'picked_up' || end === 'not_bought') await applyAction(b.id, 'shop_yes')
      if (end) await applyAction(b.id, end)
    }
    const owed = await payoutsOwed()
    expect(owed).toEqual([{ shopId: shop.id, shopName: 'Sharma Garments', amount: 158, bookingIds: expect.any(Array) }])
    expect(owed[0].bookingIds).toHaveLength(2)
    await markPaidOut(owed[0].bookingIds)
    expect(await payoutsOwed()).toEqual([])
  })
})
