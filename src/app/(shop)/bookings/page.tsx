import Link from 'next/link'
import { requireShopper } from '@/lib/auth'
import { bookingsFor, type BookingView } from '@/lib/booking-view'
import { expireUnpaid, type BookingStatus } from '@/lib/bookings'
import { BOOKING_AMOUNT, TIME_ZONE, label } from '@/lib/constants'

const STATUS: Record<BookingStatus, string> = {
  pending_payment: 'Waiting for your ₹99',
  awaiting_shop: 'Payment received. Waiting for the shop to check the piece',
  confirmed: 'Confirmed. The shop is holding it for you',
  not_available: 'The shop could not provide it',
  not_bought: 'Closed. You saw it and did not buy',
  picked_up: 'Collected',
  delivered: 'Delivered',
  no_show: 'Closed. The hold ended before you came',
  expired: 'Lapsed because it was not paid within 2 hours',
  cancelled: 'Cancelled',
}

const until = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { timeZone: TIME_ZONE, weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

function Booking({ booking }: { booking: BookingView }) {
  return (
    <li className="panel space-y-2">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2>{booking.title}</h2>
          <p className="text-muted">{booking.shopName}, size {label(booking.size)}, {booking.mode === 'delivery' ? 'delivery' : 'pickup'}</p>
        </div>
        <span className="tag shrink-0">₹{booking.price}</span>
      </div>
      <p className="font-semibold">{STATUS[booking.status]}</p>
      <p>Booking code <strong className="font-display text-xl tracking-widest">{booking.code}</strong></p>

      {booking.status === 'pending_payment' && (
        <div className="notice space-y-2">
          <p>Write <strong>{booking.code}</strong> in the payment note so we can match it. Pay within 2 hours or the piece is released.</p>
          <a className="btn" href={process.env.PAYMENT_LINK_URL} target="_blank" rel="noreferrer">Pay ₹{BOOKING_AMOUNT}</a>
        </div>
      )}
      {booking.status === 'confirmed' && (
        <div className="space-y-1">
          <p>{booking.address}</p>
          <p><a className="underline" href={booking.mapUrl} target="_blank" rel="noreferrer">Open in Google Maps</a></p>
          <p>Held until {until(booking.holdUntil!)}.</p>
          <p>₹{booking.balance} to pay {booking.mode === 'delivery' ? 'the shop on delivery' : 'at the shop'}.</p>
        </div>
      )}
      {booking.refund === 'refund_due' && <p className="notice">Your ₹{BOOKING_AMOUNT} refund is being processed.</p>}
      {booking.refund === 'refunded' && <p className="text-muted">Your ₹{BOOKING_AMOUNT} has been refunded.</p>}
    </li>
  )
}

export default async function BookingsPage({ searchParams }: { searchParams: Promise<{ booked?: string }> }) {
  const shopper = await requireShopper('/bookings')
  await expireUnpaid()
  const bookings = await bookingsFor(shopper.id)
  const booked = (await searchParams).booked === '1'
  return (
    <div className="space-y-4">
      <h1>My bookings</h1>
      {booked && <p role="status" className="notice">Booked. Now pay ₹{BOOKING_AMOUNT} to send it to the shop.</p>}
      {bookings.length === 0 && <p>No bookings yet. <Link className="underline" href="/">See what is nearby</Link></p>}
      <ul className="space-y-3">{bookings.map(b => <Booking key={b.id} booking={b} />)}</ul>
    </div>
  )
}
