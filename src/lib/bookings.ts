import 'server-only'
import type { Size } from './constants'
import { db } from './db'
import type { Point } from './browse'
import { isNearby } from './location'

export type BookingStatus =
  | 'pending_payment' | 'awaiting_shop' | 'confirmed' | 'not_available' | 'not_bought'
  | 'picked_up' | 'delivered' | 'no_show' | 'expired' | 'cancelled'
export type BookingMode = 'pickup' | 'delivery'
export type BookingAction =
  | 'shop_yes' | 'shop_no' | 'no_answer' | 'picked_up' | 'delivered' | 'not_bought' | 'no_show' | 'cancel'

export type Booking = {
  id: string
  code: string
  listing_id: string
  shop_id: string
  shopper_id: string
  size: Size
  mode: BookingMode
  delivery_address: string | null
  price: number
  status: BookingStatus
  created_at: string
  awaiting_since: string | null
  answered_at: string | null
  hold_until: string | null
}

const CODES = [
  'SIZE_TAKEN', 'UNAVAILABLE', 'TOO_MANY_UNPAID', 'DELIVERY_NOT_OFFERED',
  'ADDRESS_REQUIRED', 'BAD_TRANSITION', 'OPEN_BOOKING',
  'DUPLICATE_REFERENCE', 'NO_LOCATION', 'TOO_FAR',
] as const
export type BookingErrorCode = (typeof CODES)[number]

export class BookingError extends Error {
  constructor(readonly code: BookingErrorCode) {
    super(code)
    this.name = 'BookingError'
  }
}

async function call<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await db().rpc(fn, args)
  if (!error) return data as T
  const code = error.message.includes('"payments_reference_once"')
    ? 'DUPLICATE_REFERENCE'
    : CODES.find(c => error.message === c)
  throw code ? new BookingError(code) : new Error(error.message)
}

export const createBooking = (input: {
  shopperId: string
  listingId: string
  size: Size
  mode: BookingMode
  address?: string
}) =>
  call<Booking>('create_booking', {
    p_shopper: input.shopperId,
    p_listing: input.listingId,
    p_size: input.size,
    p_mode: input.mode,
    p_address: input.address ?? null,
  })

export const recordPayment = (bookingId: string, reference: string) =>
  call<Booking>('record_payment', { p_booking: bookingId, p_reference: reference })

export const applyAction = (bookingId: string, action: BookingAction) =>
  call<Booking>('apply_booking_action', { p_booking: bookingId, p_action: action })

export const markRefunded = (bookingId: string) => call<void>('mark_refunded', { p_booking: bookingId })

export const setSizeStatus = (listingId: string, size: Size, status: 'available' | 'sold') =>
  call<void>('set_size_status', { p_listing: listingId, p_size: size, p_status: status })

export const removeListing = (listingId: string) => call<void>('remove_listing', { p_listing: listingId })

export const expireUnpaid = () => call<number>('expire_unpaid')

export const editBookableListing = (listingId: string, d: { title: string; item_type: string; audience: string; colour: string; price: number; fabric: string | null; occasion: string | null }) =>
  call<void>('update_listing', {
    p_listing: listingId, p_title: d.title, p_type: d.item_type, p_audience: d.audience, p_colour: d.colour, p_price: d.price,
    p_fabric: d.fabric, p_occasion: d.occasion,
  })

/** A shopper can only book a piece from a shop near where they are now. */
export async function createNearbyBooking(input: Parameters<typeof createBooking>[0], here: Point | null) {
  if (!here) throw new BookingError('NO_LOCATION')
  const { data, error } = await db().from('listings').select('shops(lat, lng)').eq('id', input.listingId).maybeSingle()
  if (error) throw new Error(error.message)
  const shop = data?.shops as unknown as Point | undefined
  if (!shop) throw new BookingError('UNAVAILABLE')
  if (!isNearby(here, shop)) throw new BookingError('TOO_FAR')
  return createBooking(input)
}
