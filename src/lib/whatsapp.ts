import type { BookingStatus } from './bookings'
import { APP_NAME, BOOKING_AMOUNT, type Size } from './constants'

type MessageBooking = { title: string; size: Size; price: number; code: string; status: BookingStatus; shopName: string }

export const waLink = (phone: string, text: string) =>
  `https://wa.me/${phone.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`

export const shopMessage = (b: MessageBooking) =>
  `${APP_NAME}: Is this available? ${b.title}, size ${b.size}, ₹${b.price}. Booking ${b.code}. Reply YES or NO.`

export const reminderMessage = (b: MessageBooking) =>
  `${APP_NAME} reminder: please reply YES or NO for booking ${b.code} (${b.title}, size ${b.size}).`

export function shopperMessage(b: MessageBooking) {
  const what = `${b.title}, size ${b.size} (booking ${b.code})`
  switch (b.status) {
    case 'pending_payment':
      return `${APP_NAME}: we are waiting for your ₹${BOOKING_AMOUNT} for ${what}. Write ${b.code} in the payment note.`
    case 'confirmed':
      return `${APP_NAME}: confirmed. ${b.shopName} is holding ${what}. Address and hold time are under My bookings.`
    case 'not_available':
    case 'cancelled':
      return `${APP_NAME}: sorry, ${what} is not available. Any ₹${BOOKING_AMOUNT} you paid is being refunded.`
    default:
      return `${APP_NAME}: an update on ${what}. See My bookings.`
  }
}

export const stillAvailableMessage = (pieces: { title: string; price: number; sizes: string[] }[]) =>
  [`${APP_NAME}: which of these are sold? Reply with the numbers.`,
    ...pieces.map((p, i) => `${i + 1}. ${p.title}, ${p.sizes.join(' ')}, ₹${p.price}`)].join('\n')
