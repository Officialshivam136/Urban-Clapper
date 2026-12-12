'use server'
import { redirect } from 'next/navigation'
import { requireShopper } from '@/lib/auth'
import { BookingError, createNearbyBooking, type BookingErrorCode } from '@/lib/bookings'
import { SIZES } from '@/lib/constants'
import { db, must } from '@/lib/db'
import { logEvent } from '@/lib/events'
import { userLocation } from '@/lib/user-location'

const MESSAGES: Partial<Record<BookingErrorCode, string>> = {
  SIZE_TAKEN: 'Someone just booked this size. Go back and pick another.',
  UNAVAILABLE: 'This piece is no longer available.',
  TOO_MANY_UNPAID: 'You have 3 unpaid bookings. Pay or wait for one to lapse, then book again.',
  DELIVERY_NOT_OFFERED: 'This shop does not deliver. Choose pickup.',
  ADDRESS_REQUIRED: 'Enter the delivery address.',
  NO_LOCATION: 'Turn on your location, then confirm again.',
  TOO_FAR: 'This shop is too far from where you are to book.',
}

export async function bookAction(_prev: { error?: string }, form: FormData): Promise<{ error?: string }> {
  const listingId = String(form.get('listingId'))
  const shopper = await requireShopper(`/listing/${listingId}/book?size=${encodeURIComponent(String(form.get('size')))}`)

  const size = SIZES.find(s => s === form.get('size'))
  if (!size) return { error: 'Go back and pick a size.' }
  const name = String(form.get('name') ?? shopper.name ?? '').trim().slice(0, 80)
  if (!name) return { error: 'Enter your name.' }
  if (name !== shopper.name) await must(db().from('shoppers').update({ name }).eq('id', shopper.id).select())

  try {
    const booking = await createNearbyBooking({
      shopperId: shopper.id,
      listingId,
      size,
      mode: form.get('mode') === 'delivery' ? 'delivery' : 'pickup',
      address: String(form.get('address') ?? '').slice(0, 300),
    }, await userLocation())
    await logEvent('booking', { shopId: booking.shop_id, listingId, shopperId: shopper.id })
  } catch (error) {
    if (error instanceof BookingError) return { error: MESSAGES[error.code] ?? 'We could not book this. Try again.' }
    throw error
  }
  redirect('/bookings?booked=1')
}
