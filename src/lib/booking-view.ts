import 'server-only'
import { mapUrl } from './browse'
import { UNPAID_HOURS } from './constants'
import type { BookingMode, BookingStatus } from './bookings'
import type { Size } from './constants'
import { db, must } from './db'
import { balanceDue } from './money'

export type BookingView = {
  id: string
  code: string
  status: BookingStatus
  size: Size
  mode: BookingMode
  price: number
  balance: number
  title: string
  shopName: string
  refund: 'refund_due' | 'refunded' | null
  address?: string
  mapUrl?: string
  holdUntil?: string
  payBy?: string
}

type Row = {
  id: string; code: string; status: BookingStatus; size: Size; mode: BookingMode; price: number; hold_until: string | null; created_at: string
  listings: { title: string }
  shops: { name: string; address: string; lat: number; lng: number }
  payments: { status: string } | { status: string }[] | null
}

export async function bookingsFor(shopperId: string): Promise<BookingView[]> {
  const rows = await must<Row[]>(
    db().from('bookings')
      .select('id, code, status, size, mode, price, hold_until, created_at, listings(title), shops(name, address, lat, lng), payments(status)')
      .eq('shopper_id', shopperId).order('created_at', { ascending: false }),
  )
  return rows.map(row => {
    // One payment per booking, so PostgREST may return an object or a one-item list.
    const payment = Array.isArray(row.payments) ? row.payments[0] : row.payments
    return {
      id: row.id, code: row.code, status: row.status, size: row.size, mode: row.mode, price: row.price,
      balance: balanceDue(row.price),
      title: row.listings.title,
      shopName: row.shops.name,
      refund: payment?.status === 'refund_due' || payment?.status === 'refunded' ? payment.status : null,
      ...(row.status === 'pending_payment' && {
        payBy: new Date(Date.parse(row.created_at) + UNPAID_HOURS * 3_600_000).toISOString(),
      }),
      // The shop's address and hold time are shared only after the shop confirms.
      ...(row.status === 'confirmed' && {
        address: row.shops.address,
        mapUrl: mapUrl(row.shops),
        holdUntil: row.hold_until!,
      }),
    }
  })
}
