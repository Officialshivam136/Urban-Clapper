import Link from 'next/link'
import { requireShopper } from '@/lib/auth'
import { bookingsFor, type BookingView } from '@/lib/booking-view'
import { expireUnpaid, type BookingStatus } from '@/lib/bookings'
import { BOOKING_AMOUNT, TIME_ZONE, label } from '@/lib/constants'
import { bookingSteps } from '@/lib/ui'
import { EmptyRail } from '@/components/art'
import { Progress } from './progress'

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

function Booking({ booking, index }: { booking: BookingView; index: number }) {
  const steps = bookingSteps(booking.status, booking.mode)
  return (
    <li className="panel rise space-y-2" style={{ '--i': index } as React.CSSProperties}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2>{booking.title}</h2>
          <p className="text-muted">{booking.shopName}, {booking.size === 'FREE' ? 'free size' : `size ${label(booking.size)}`}, {booking.mode === 'delivery' ? 'delivery' : 'pickup'}</p>
        </div>
        <span className="tag shrink-0">₹{booking.price}</span>
      </div>
      {steps && <Progress steps={steps} />}
      <p className="font-semibold">{STATUS[booking.status]}</p>
      <p>Booking code <strong className="font-display text-xl tracking-widest">{booking.code}</strong></p>

      {booking.status === 'pending_payment' && (
        <div className="notice space-y-2">
          <p>Write <strong>{booking.code}</strong> in the payment note so we can match it. Pay by <strong>{until(booking.payBy!)}</strong> or the piece is released.</p>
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
      {booked && (
        <div role="status" className="notice rise flex items-center gap-3">
          <svg viewBox="0 0 40 40" className="size-10 shrink-0" fill="none" aria-hidden="true">
            <circle cx="20" cy="20" r="18" fill="var(--color-ink)" />
            <path className="draw" pathLength="1" d="m11 21 6 6 12-13" stroke="var(--color-haldi)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <p>Booked. Now pay ₹{BOOKING_AMOUNT} to send it to the shop.</p>
        </div>
      )}
      {bookings.length === 0 && (
        <div className="panel rise space-y-3 text-center">
          <EmptyRail />
          <p>No bookings yet.</p>
          <Link className="btn" href="/">See what is nearby</Link>
        </div>
      )}
      <ul className="space-y-3">{bookings.map((b, i) => <Booking key={b.id} booking={b} index={i} />)}</ul>
    </div>
  )
}
