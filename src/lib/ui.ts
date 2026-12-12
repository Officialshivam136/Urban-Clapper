import type { SearchQuery } from './browse'
import type { BookingMode, BookingStatus } from './bookings'
import { DEFAULT_RADIUS_KM, type Category } from './constants'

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

/** The browse address with a different category and everything else unchanged. */
export function browseHref(query: SearchQuery, category: Category | undefined) {
  const params = new URLSearchParams()
  const entries = {
    category, audience: query.audience, colour: query.colour, size: query.size, min: query.min, max: query.max,
    radius: query.radiusKm === DEFAULT_RADIUS_KM ? undefined : query.radiusKm,
    lat: query.fromMarketCentre ? undefined : query.lat,
    lng: query.fromMarketCentre ? undefined : query.lng,
  }
  for (const [key, value] of Object.entries(entries)) if (value !== undefined) params.set(key, String(value))
  return params.size ? `/?${params}` : '/'
}
