import { beforeEach, describe, expect, it } from 'vitest'
import {
  applyAction, createBooking, expireUnpaid, markRefunded, recordPayment, removeListing, setSizeStatus,
} from '@/lib/bookings'
import { db, must } from '@/lib/db'
import { anonClient, resetDb, seedListing, seedShop, seedShopper } from './helpers'

let shopId: string
let listingId: string
let shopperId: string

beforeEach(async () => {
  await resetDb()
  shopId = (await seedShop()).id
  listingId = (await seedListing(shopId, { sizes: { M: 'available', L: 'available' } })).id
  shopperId = await seedShopper()
})

const book = (extra: Record<string, unknown> = {}) =>
  createBooking({ shopperId, listingId, size: 'M', mode: 'pickup', ...extra } as Parameters<typeof createBooking>[0])

const sizeStatus = async (size = 'M', id = listingId) =>
  (await must(db().from('listing_sizes').select('status').match({ listing_id: id, size }).single())).status
const payment = async (bookingId: string) =>
  (await must(db().from('payments').select('status, refund_reason').eq('booking_id', bookingId)))[0]
const patch = async (id: string, values: Record<string, unknown>) =>
  must(db().from('bookings').update(values).eq('id', id).select())
const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString()

async function awaitingShop(extra = {}) {
  const b = await book(extra)
  return recordPayment(b.id, `pay_${b.id}`)
}
async function confirmed(extra = {}) {
  return applyAction((await awaitingShop(extra)).id, 'shop_yes')
}
const code = (c: string) => expect.objectContaining({ code: c })

describe('creating a booking', () => {
  it('holds the size and copies the price', async () => {
    const b = await book()
    expect(b).toMatchObject({ status: 'pending_payment', price: 799, size: 'M' })
    expect(b.code).toMatch(/^[ABCDEFGHJKLMNPQRSTUVWXYZ2-9]{6}$/)
    expect(await sizeStatus()).toBe('held')
    expect(await payment(b.id)).toBeUndefined()
  })

  it('gives one size to only one of two simultaneous bookings', async () => {
    const other = await seedShopper()
    const results = await Promise.allSettled([book(), book({ shopperId: other })])
    expect(results.filter(r => r.status === 'fulfilled')).toHaveLength(1)
  })

  it('keeps other sizes bookable', async () => {
    await book()
    await expect(book({ size: 'L' })).resolves.toMatchObject({ size: 'L' })
    await expect(book()).rejects.toEqual(code('SIZE_TAKEN'))
  })

  it('refuses a fourth unpaid booking', async () => {
    for (let i = 0; i < 3; i++) await book({ listingId: (await seedListing(shopId)).id })
    await expect(book()).rejects.toEqual(code('TOO_MANY_UNPAID'))
  })

  it('refuses a shop or listing that search would hide', async () => {
    await must(db().from('shops').update({ status: 'paused' }).eq('id', shopId).select())
    await expect(book()).rejects.toEqual(code('UNAVAILABLE'))
    const stale = await seedListing((await seedShop()).id, { last_confirmed_at: hoursAgo(15 * 24) })
    await expect(book({ listingId: stale.id })).rejects.toEqual(code('UNAVAILABLE'))
  })

  it('offers delivery only when the shop does, and needs an address', async () => {
    await expect(book({ mode: 'delivery', address: '12 MG Road' })).rejects.toEqual(code('DELIVERY_NOT_OFFERED'))
    await must(db().from('shops').update({ delivers: true, delivery_radius_km: 3 }).eq('id', shopId).select())
    await expect(book({ mode: 'delivery', address: '  ' })).rejects.toEqual(code('ADDRESS_REQUIRED'))
    await expect(book({ mode: 'delivery', address: '12 MG Road' })).resolves.toMatchObject({ delivery_address: '12 MG Road' })
  })
})

describe('transitions', () => {
  it('expires an unpaid booking after 2 hours and frees the size', async () => {
    const b = await book()
    await patch(b.id, { created_at: hoursAgo(1.9) })
    expect(await expireUnpaid()).toBe(0)
    await patch(b.id, { created_at: hoursAgo(2.1) })
    expect(await expireUnpaid()).toBe(1)
    expect(await sizeStatus()).toBe('available')
  })

  it('records a payment', async () => {
    const b = await awaitingShop()
    expect(b.status).toBe('awaiting_shop')
    expect(await sizeStatus()).toBe('held')
    expect((await payment(b.id)).status).toBe('paid')
  })

  it('accepts a late payment when the size is still free', async () => {
    const b = await book()
    await patch(b.id, { created_at: hoursAgo(3) })
    await expireUnpaid()
    expect((await recordPayment(b.id, 'late')).status).toBe('awaiting_shop')
    expect(await sizeStatus()).toBe('held')
  })

  it('marks a late payment for refund when the size is taken', async () => {
    const b = await book()
    await patch(b.id, { created_at: hoursAgo(3) })
    await expireUnpaid()
    await book({ shopperId: await seedShopper() })
    expect((await recordPayment(b.id, 'late')).status).toBe('cancelled')
    expect(await sizeStatus()).toBe('held')
    expect(await payment(b.id)).toMatchObject({ status: 'refund_due', refund_reason: 'late_payment' })
  })

  it('refuses a second payment', async () => {
    const b = await awaitingShop()
    await expect(recordPayment(b.id, 'again')).rejects.toEqual(code('BAD_TRANSITION'))
    expect(await must(db().from('payments').select('id'))).toHaveLength(1)
  })

  it('shop_yes confirms and refreshes the listing', async () => {
    await must(db().from('listings').update({ last_confirmed_at: hoursAgo(100) }).eq('id', listingId).select())
    const b = await confirmed()
    expect(b.status).toBe('confirmed')
    expect(await sizeStatus()).toBe('held')
    const l = await must(db().from('listings').select('last_confirmed_at').eq('id', listingId).single())
    expect(Date.now() - Date.parse(l.last_confirmed_at)).toBeLessThan(60_000)
  })

  it('holds until the end of the next day in India', async () => {
    const b = await confirmed()
    const inIndia = (d: Date) => d.toLocaleString('sv-SE', { timeZone: 'Asia/Kolkata' })
    const tomorrow = inIndia(new Date(Date.now() + 86_400_000)).slice(0, 10)
    expect(inIndia(new Date(b.hold_until!))).toBe(`${tomorrow} 23:59:59`)
  })

  it.each([['shop_no', 'not_available'], ['no_answer', 'no_answer']] as const)(
    '%s refunds and marks the size sold', async (action, reason) => {
      const b = await applyAction((await awaitingShop()).id, action)
      expect(b.status).toBe('not_available')
      expect(await sizeStatus()).toBe('sold')
      expect(await payment(b.id)).toMatchObject({ status: 'refund_due', refund_reason: reason })
      await markRefunded(b.id)
      expect((await payment(b.id)).status).toBe('refunded')
    })

  it('picked_up sells the size and keeps the payment', async () => {
    const b = await applyAction((await confirmed()).id, 'picked_up')
    expect(b.status).toBe('picked_up')
    expect(await sizeStatus()).toBe('sold')
    expect((await payment(b.id)).status).toBe('paid')
  })

  it('delivered is only for delivery bookings', async () => {
    await must(db().from('shops').update({ delivers: true, delivery_radius_km: 3 }).eq('id', shopId).select())
    const b = await confirmed({ mode: 'delivery', address: '12 MG Road' })
    await expect(applyAction(b.id, 'picked_up')).rejects.toEqual(code('BAD_TRANSITION'))
    expect((await applyAction(b.id, 'delivered')).status).toBe('delivered')
    expect(await sizeStatus()).toBe('sold')
  })

  it('not_bought keeps the ₹99 and frees the size', async () => {
    const b = await applyAction((await confirmed()).id, 'not_bought')
    expect(b.status).toBe('not_bought')
    expect(await sizeStatus()).toBe('available')
    expect((await payment(b.id)).status).toBe('kept')
  })

  it('no_show is allowed only after the hold ends', async () => {
    const b = await confirmed()
    await expect(applyAction(b.id, 'no_show')).rejects.toEqual(code('BAD_TRANSITION'))
    await patch(b.id, { hold_until: hoursAgo(1) })
    expect((await applyAction(b.id, 'no_show')).status).toBe('no_show')
    expect(await sizeStatus()).toBe('available')
    expect((await payment(b.id)).status).toBe('kept')
  })

  it('cancel frees the size and refunds if paid', async () => {
    const unpaid = await book()
    expect((await applyAction(unpaid.id, 'cancel')).status).toBe('cancelled')
    expect(await payment(unpaid.id)).toBeUndefined()
    const paid = await confirmed()
    await applyAction(paid.id, 'cancel')
    expect(await sizeStatus()).toBe('available')
    expect(await payment(paid.id)).toMatchObject({ status: 'refund_due', refund_reason: 'cancelled' })
  })

  it('rejects an action that does not fit the status', async () => {
    const b = await book()
    await expect(applyAction(b.id, 'shop_yes')).rejects.toEqual(code('BAD_TRANSITION'))
    await expect(markRefunded(b.id)).rejects.toEqual(code('BAD_TRANSITION'))
  })
})

describe('admin stock changes', () => {
  it('refuses to change or remove a piece with an open booking', async () => {
    await book()
    await expect(setSizeStatus(listingId, 'M', 'available')).rejects.toEqual(code('OPEN_BOOKING'))
    await expect(removeListing(listingId)).rejects.toEqual(code('OPEN_BOOKING'))
    await setSizeStatus(listingId, 'L', 'sold')
    expect(await sizeStatus('L')).toBe('sold')
  })
})

describe('access', () => {
  it('cannot be called anonymously', async () => {
    const calls: [string, Record<string, unknown>][] = [
      ['expire_unpaid', {}],
      ['create_booking', { p_shopper: shopperId, p_listing: listingId, p_size: 'M', p_mode: 'pickup', p_address: null }],
      ['record_payment', { p_booking: shopId, p_reference: 'x' }],
      ['apply_booking_action', { p_booking: shopId, p_action: 'shop_yes' }],
      ['mark_refunded', { p_booking: shopId }],
      ['set_size_status', { p_listing: listingId, p_size: 'M', p_status: 'sold' }],
      ['remove_listing', { p_listing: listingId }],
    ]
    for (const [fn, args] of calls) {
      const { error } = await anonClient().rpc(fn, args)
      expect(error?.code, fn).toBe('42501')
    }
    expect(await sizeStatus()).toBe('available')
  })
})

describe('payment references', () => {
  it('refuses a reference already used on another booking, whatever its case or spacing', async () => {
    const shop = await seedShop()
    const listing = await seedListing(shop.id, { sizes: { M: 'available', L: 'available' } })
    const first = await createBooking({ shopperId: await seedShopper(), listingId: listing.id, size: 'M', mode: 'pickup' })
    const second = await createBooking({ shopperId: await seedShopper(), listingId: listing.id, size: 'L', mode: 'pickup' })
    await recordPayment(first.id, 'UPI-42')
    await expect(recordPayment(second.id, '  upi-42 ')).rejects.toMatchObject({ code: 'DUPLICATE_REFERENCE' })
    expect((await recordPayment(second.id, 'UPI-43')).status).toBe('awaiting_shop')
  })
})
