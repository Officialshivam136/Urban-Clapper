import { beforeEach, describe, expect, it } from 'vitest'
import { findBooking } from '@/lib/admin-bookings'
import { bookingsFor } from '@/lib/booking-view'
import { applyAction, createBooking, recordPayment, removeListing } from '@/lib/bookings'
import { db, must } from '@/lib/db'
import { resetDb, seedListing, seedShop, seedShopper } from './helpers'

beforeEach(resetDb)

const booked = async () => {
  const listing = await seedListing((await seedShop()).id)
  const shopperId = await seedShopper()
  return { shopperId, booking: await createBooking({ shopperId, listingId: listing.id, size: 'M', mode: 'pickup' }) }
}
const payment = (id: string) => must(db().from('payments').select('status, refund_reason').eq('booking_id', id).maybeSingle())

describe('money that arrives for a cancelled booking', () => {
  it('can be recorded, and goes to the refund list', async () => {
    const { booking } = await booked()
    await applyAction(booking.id, 'cancel')
    expect((await recordPayment(booking.id, 'UPI-1')).status).toBe('cancelled')
    expect(await payment(booking.id)).toMatchObject({ status: 'refund_due', refund_reason: 'cancelled' })
  })
  it('is found by its booking code, however it is typed', async () => {
    const { booking } = await booked()
    await applyAction(booking.id, 'cancel')
    expect((await findBooking(` ${booking.code.toLowerCase()} `))?.id).toBe(booking.id)
    expect(await findBooking('NOSUCH')).toBeNull()
  })
})

describe('an unpaid booking', () => {
  it('tells the shopper the time to pay by: two hours after booking', async () => {
    const { shopperId, booking } = await booked()
    const [view] = await bookingsFor(shopperId)
    expect(Date.parse(view.payBy!) - Date.parse(booking.created_at)).toBe(2 * 3_600_000)
  })
})

describe('booking while the admin takes the piece down', () => {
  it('never leaves an open booking on a removed piece', async () => {
    const shop = await seedShop()
    let both = 0
    for (let i = 0; i < 25; i++) {
      const listing = await seedListing(shop.id)
      const shopperId = await seedShopper()
      const [made, removed] = await Promise.allSettled([
        createBooking({ shopperId, listingId: listing.id, size: 'M', mode: 'pickup' }),
        removeListing(listing.id),
      ])
      if (made.status === 'fulfilled' && removed.status === 'fulfilled') both++
    }
    expect(both).toBe(0)
  }, 120_000)
})
