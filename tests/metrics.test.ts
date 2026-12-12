import { describe, expect, it } from 'vitest'
import { computeMetrics, type MetricRows } from '@/lib/metrics'
import { stillAvailableMessage } from '@/lib/whatsapp'

const now = new Date('2026-12-20T12:00:00Z')
const day = (n: number) => new Date(now.getTime() - n * 86_400_000).toISOString()
const minutesAfter = (iso: string, m: number) => new Date(Date.parse(iso) + m * 60_000).toISOString()
const booking = (id: string, over: Partial<MetricRows['bookings'][number]> = {}) =>
  ({ id, shopper_id: 'a', status: 'awaiting_shop', created_at: day(1), awaiting_since: null, answered_at: null, hold_until: null, ...over })
const answered = (id: string, status: string, mins: number, over = {}) =>
  booking(id, { status, awaiting_since: day(1), answered_at: minutesAfter(day(1), mins), ...over })

const rows: MetricRows = {
  shops: [{ id: 's1', status: 'live' }, { id: 's2', status: 'live' }, { id: 's3', status: 'paused' }],
  listings: [{ shop_id: 's1', status: 'live', created_at: day(1) }, { shop_id: 's1', status: 'removed', created_at: day(2) },
    { shop_id: 's2', status: 'draft', created_at: day(1) }, { shop_id: 's2', status: 'live', created_at: day(30) }],
  bookings: [
    answered('b1', 'picked_up', 10, { hold_until: day(0) }),
    answered('b2', 'not_available', 30),
    answered('b3', 'not_available', 20),
    booking('b4', { shopper_id: 'b' }),
    booking('old', { shopper_id: 'b', created_at: day(20), status: 'picked_up' }),
  ],
  payments: [
    { booking_id: 'b1', status: 'paid', refund_reason: null },
    { booking_id: 'b2', status: 'refund_due', refund_reason: 'not_available' },
    { booking_id: 'b3', status: 'refunded', refund_reason: 'no_answer' },
    { booking_id: 'b4', status: 'paid', refund_reason: null },
    { booking_id: 'old', status: 'paid', refund_reason: null },
  ],
  events: [{ type: 'listing_view', created_at: day(1) }, { type: 'listing_view', created_at: day(9) }, { type: 'search', created_at: day(1) }],
}

describe('computeMetrics', () => {
  it('reports the last 7 days', () => {
    expect(computeMetrics(rows, now)).toEqual({
      shopsLive: 2,
      shopsActiveThisWeek: 1,
      newListingsPerShop: 1, // 2 published this week across 2 live shops
      searches: 1,
      views: 1,
      bookings: 4,
      confirmationRate: 1 / 3,
      avgMinutesToAnswer: 20,
      bookingToSaleRate: 1 / 4,
      refundsByReason: { not_available: 1, no_answer: 1 },
      repeatShoppers: 2,
    })
  })

  it('has no rates when there is nothing to divide by', () => {
    const empty = computeMetrics({ shops: [], listings: [], bookings: [], payments: [], events: [] }, now)
    expect(empty).toMatchObject({ confirmationRate: null, avgMinutesToAnswer: null, bookingToSaleRate: null, newListingsPerShop: null })
  })
})

describe('stillAvailableMessage', () => {
  it('lists the live pieces with their open sizes', () => {
    const text = stillAvailableMessage([{ title: 'Sweater', price: 799, sizes: ['M', 'L'] }, { title: 'Kurta', price: 499, sizes: ['FREE'] }])
    expect(text).toBe('URBAN CLAPPER: which of these are sold? Reply with the numbers.\n1. Sweater, M L, ₹799\n2. Kurta, FREE, ₹499')
  })
})
