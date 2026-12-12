import type { BookingMode, BookingStatus } from './bookings'

export type Step = { name: string; state: 'done' | 'now' | 'todo' }

/** The four stages of a booking, or null once it has fallen through. */
export function bookingSteps(status: BookingStatus, mode: BookingMode): Step[] | null {
  const reached = { pending_payment: 1, awaiting_shop: 2, confirmed: 3, picked_up: 4, delivered: 4 }[status as 'confirmed']
  if (!reached) return null
  const last = mode === 'delivery' ? (reached === 4 ? 'Delivered' : 'Delivery') : reached === 4 ? 'Collected' : 'Collect'
  return ['Booked', 'Pay ₹99', 'Shop confirms', last].map((name, i) => ({
    name,
    state: i < reached ? 'done' : i === reached ? 'now' : 'todo',
  }))
}
