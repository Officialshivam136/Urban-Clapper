import { beforeEach, describe, expect, it } from 'vitest'
import { createBooking } from '@/lib/bookings'
import { db, must } from '@/lib/db'
import { listingSchema, listListings, publishListing, updateListing, uploadPhoto } from '@/lib/listings'
import { resetDb, seedListing, seedShop, seedShopper } from './helpers'

let shopId: string
beforeEach(async () => {
  await resetDb()
  shopId = (await seedShop()).id
})

const input = () => ({
  shopId, title: 'Sweater', category: 'winter_wear', audience: 'men', colour: 'maroon',
  price: '799', sizes: ['M', 'L'], imagePath: '11111111-1111-4111-8111-111111111111.jpg',
})

describe('publishing', () => {
  it('publishes a live listing with its sizes and photo', async () => {
    const listing = await publishListing(listingSchema.parse(input()))
    expect(listing.status).toBe('live')
    expect(Date.now() - Date.parse(listing.last_confirmed_at)).toBeLessThan(60_000)
    const [row] = await listListings()
    expect(row.listing_sizes.map(s => s.size).sort()).toEqual(['L', 'M'])
    expect(row.listing_images[0].storage_path).toBe(input().imagePath)
  })

  it('needs a price of at least 99, a size, and a photo path we made', () => {
    for (const bad of [{ price: '98' }, { price: '' }, { price: '99.5' }, { sizes: [] }, { sizes: ['HUGE'] }, { imagePath: '../secret.jpg' }]) {
      expect(listingSchema.safeParse({ ...input(), ...bad }).success, JSON.stringify(bad)).toBe(false)
    }
  })

  it('accepts only JPEG bytes', async () => {
    await expect(uploadPhoto(new TextEncoder().encode('<svg/>'))).rejects.toThrow('not a JPEG')
    const path = await uploadPhoto(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0]))
    expect(path).toMatch(/^[0-9a-f-]{36}\.jpg$/)
  })

  it('editing a price does not change an existing booking', async () => {
    const listing = await seedListing(shopId)
    const booking = await createBooking({ shopperId: await seedShopper(), listingId: listing.id, size: 'M', mode: 'pickup' })
    await updateListing(listing.id, { title: 'New', category: 'other', audience: 'kids', colour: 'blue', price: '999' })
    expect((await must(db().from('bookings').select('price').eq('id', booking.id).single())).price).toBe(799)
  })
})
