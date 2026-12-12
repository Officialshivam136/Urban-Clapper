import { beforeEach, describe, expect, it } from 'vitest'
import { createNearbyBooking } from '@/lib/bookings'
import { db, must } from '@/lib/db'
import { north, resetDb, seedListing, seedShop, seedShopper } from './helpers'

beforeEach(resetDb)

describe('createNearbyBooking', () => {
  const setup = async () => {
    const listing = await seedListing((await seedShop()).id)
    return { shopperId: await seedShopper(), listingId: listing.id, size: 'M' as const, mode: 'pickup' as const }
  }
  const count = async () => (await must(db().from('bookings').select('id'))).length

  it('books for a shopper near the shop', async () => {
    expect((await createNearbyBooking(await setup(), north(2))).status).toBe('pending_payment')
  })
  it('refuses a shopper who is too far, and holds nothing', async () => {
    await expect(createNearbyBooking(await setup(), north(6))).rejects.toMatchObject({ code: 'TOO_FAR' })
    expect(await count()).toBe(0)
  })
  it('refuses a shopper whose location is unknown', async () => {
    await expect(createNearbyBooking(await setup(), null)).rejects.toMatchObject({ code: 'NO_LOCATION' })
    expect(await count()).toBe(0)
  })
})
