import 'server-only'
import { expireUnpaid, type BookingMode, type BookingStatus } from './bookings'
import type { Size } from './constants'
import { db, must } from './db'

export type AdminBooking = {
  id: string
  code: string
  status: BookingStatus
  size: Size
  mode: BookingMode
  delivery_address: string | null
  price: number
  created_at: string
  awaiting_since: string | null
  hold_until: string | null
  listings: { title: string }
  shops: { name: string; whatsapp_number: string }
  shoppers: { name: string | null; phone: string }
  payments: { status: string; reference: string } | null
}

const COLUMNS = 'id, code, status, size, mode, delivery_address, price, created_at, awaiting_since, hold_until, listings(title), shops(name, whatsapp_number), shoppers(name, phone), payments(status, reference)'

/** Open bookings, recently lapsed ones (a payment may still arrive) and refunds due. Oldest first. */
export async function adminQueue() {
  await expireUnpaid()
  const since = new Date(Date.now() - 3 * 86_400_000).toISOString()
  const [open, lapsed, refunds] = await Promise.all([
    must<AdminBooking[]>(db().from('bookings').select(COLUMNS)
      .in('status', ['pending_payment', 'awaiting_shop', 'confirmed']).order('created_at')),
    must<AdminBooking[]>(db().from('bookings').select(COLUMNS)
      .eq('status', 'expired').gt('created_at', since).order('created_at')),
    must<AdminBooking[]>(db().from('bookings').select(COLUMNS.replace('payments(', 'payments!inner('))
      .eq('payments.status', 'refund_due').order('created_at')),
  ])
  const by = (status: BookingStatus) => open.filter(b => b.status === status)
  return {
    unpaid: by('pending_payment'),
    awaiting: by('awaiting_shop').sort((a, b) => (a.awaiting_since ?? '').localeCompare(b.awaiting_since ?? '')),
    confirmed: by('confirmed'),
    lapsed,
    refunds,
  }
}

/** Any booking, open or closed, by the code the shopper writes on the payment. */
export async function findBooking(code: string): Promise<AdminBooking | null> {
  const { data, error } = await db().from('bookings').select(COLUMNS).eq('code', code.trim().toUpperCase()).maybeSingle()
  if (error) throw new Error(error.message)
  return data as unknown as AdminBooking | null
}
