import Link from 'next/link'
import { PageHead } from '@/components/page-head'
import { listShops } from '@/lib/shops'
import { requireAdmin } from '@/lib/auth'
import { adminQueue, findBooking, type AdminBooking } from '@/lib/admin-bookings'
import type { BookingAction } from '@/lib/bookings'
import { BOOKING_AMOUNT, TIME_ZONE, label } from '@/lib/constants'
import { payoutsOwed } from '@/lib/payouts'
import { reminderMessage, shopMessage, shopperMessage, waLink } from '@/lib/whatsapp'
import { bookingAction, paidOutAction, paymentAction, refundedAction } from './actions'

const time = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { timeZone: TIME_ZONE, day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

const forMessage = (b: AdminBooking) => ({
  title: b.listings.title, size: b.size, price: b.price, code: b.code, status: b.status, shopName: b.shops.name,
})

function Message({ phone, text, children }: { phone: string; text: string; children: React.ReactNode }) {
  return <a className="btn-quiet" href={waLink(phone, text)} target="_blank" rel="noreferrer">{children}</a>
}

function Act({ booking, action, children }: { booking: AdminBooking; action: BookingAction; children: React.ReactNode }) {
  return <form action={bookingAction.bind(null, booking.id, action)}><button className="btn-quiet">{children}</button></form>
}

function PaymentForm({ booking }: { booking: AdminBooking }) {
  return (
    <form action={paymentAction.bind(null, booking.id)} className="flex gap-2">
      <input className="field" name="reference" placeholder="Payment reference" aria-label={`Payment reference for ${booking.code}`} required />
      <button className="btn shrink-0">₹{BOOKING_AMOUNT} received</button>
    </form>
  )
}

function Section({ title, bookings, empty, children }: {
  title: string; bookings: AdminBooking[]; empty?: string; children: (b: AdminBooking) => React.ReactNode
}) {
  if (bookings.length === 0 && !empty) return null
  return (
    <section id={title.split(' ')[0].toLowerCase()} className="scroll-mt-20 space-y-2">
      <h2>{title} ({bookings.length})</h2>
      {bookings.length === 0 && <p className="text-muted">{empty}</p>}
      {bookings.map((b, i) => (
        <div key={b.id} className="panel rise space-y-2" style={{ '--i': i } as React.CSSProperties}>
          <p className="flex flex-wrap items-center gap-2">
            <strong className="rounded-md bg-ink px-2 py-0.5 font-display tracking-widest text-white">{b.code}</strong>
            <span className="mr-auto font-semibold">{b.listings.title}, size {label(b.size)}</span>
            <span className="tag">₹{b.price}</span>
          </p>
          <p className="text-muted">
            {b.shops.name}. {b.shoppers.name} {b.shoppers.phone}. Booked {time(b.created_at)}.
            {b.mode === 'delivery' && <> Deliver to: {b.delivery_address}</>}
          </p>
          {children(b)}
        </div>
      ))}
    </section>
  )
}

export default async function BookingsAdminPage({ searchParams }: { searchParams: Promise<{ message?: string; code?: string }> }) {
  await requireAdmin()
  const waiting = (await listShops()).filter(shop => shop.status === 'pending').length
  const { message, code } = await searchParams
  const found = code ? await findBooking(code) : null
  const [queue, owed] = await Promise.all([adminQueue(), payoutsOwed()])

  return (
    <>
      <PageHead title="Bookings" sub="Oldest first. Start with what waits on the shop." />
      {waiting > 0 && <p className="notice"><Link className="underline" href="/admin/shops">{waiting === 1 ? '1 new shop is' : `${waiting} new shops are`} waiting for approval</Link></p>}
      <nav aria-label="Jump to" className="grid grid-cols-4 gap-2">
        {([['To confirm', queue.awaiting.length, 'waiting'], ['Unpaid', queue.unpaid.length, 'waiting'],
          ['On hold', queue.confirmed.length, 'held'], ['Refunds', queue.refunds.length, 'refunds']] as const).map(([name, count, to], i) => (
          <a key={name} href={`#${to}`} className={`chip rise min-w-0 text-center leading-tight ${count ? 'border-rani' : ''}`} style={{ '--i': i } as React.CSSProperties}>
            <span className={`font-display text-2xl ${count ? 'text-rani' : 'text-muted'}`}>{count}</span>
            {name}
          </a>
        ))}
      </nav>
      {message && <p role="status" className="notice rise">{message}</p>}

      <form className="flex gap-2">
        <input className="field" name="code" placeholder="Booking code" aria-label="Booking code" defaultValue={code} maxLength={8} required />
        <button className="btn-quiet shrink-0">Find</button>
      </form>
      {code && !found && <p className="text-muted">No booking has the code {code}.</p>}
      {found && (
        <Section title="Found" bookings={[found]}>
          {b => (
            <>
              <p>Status: {label(b.status).replaceAll('_', ' ')}{b.payments && `. Payment ${b.payments.reference}`}</p>
              {!b.payments && ['pending_payment', 'expired', 'cancelled'].includes(b.status) && <PaymentForm booking={b} />}
            </>
          )}
        </Section>
      )}

      <Section title="Waiting for the shop" bookings={queue.awaiting} empty="Nothing to confirm.">
        {b => (
          <div className="flex flex-wrap gap-2">
            <Message phone={b.shops.whatsapp_number} text={shopMessage(forMessage(b))}>Ask the shop</Message>
            <Message phone={b.shops.whatsapp_number} text={reminderMessage(forMessage(b))}>Remind</Message>
            <Act booking={b} action="shop_yes">Shop said yes</Act>
            <Act booking={b} action="shop_no">Shop said no</Act>
            <Act booking={b} action="no_answer">No answer</Act>
            <Act booking={b} action="cancel">Cancel</Act>
          </div>
        )}
      </Section>

      <Section title="Waiting for payment" bookings={queue.unpaid} empty="No unpaid bookings.">
        {b => (
          <>
            <PaymentForm booking={b} />
            <div className="flex flex-wrap gap-2">
              <Message phone={b.shoppers.phone} text={shopperMessage(forMessage(b))}>Message shopper</Message>
              <Act booking={b} action="cancel">Cancel</Act>
            </div>
          </>
        )}
      </Section>

      <Section title="Held for the shopper" bookings={queue.confirmed} empty="Nothing on hold.">
        {b => (
          <>
            <p>Held until {time(b.hold_until!)}</p>
            <div className="flex flex-wrap gap-2">
              <Message phone={b.shoppers.phone} text={shopperMessage(forMessage(b))}>Tell the shopper</Message>
              <Act booking={b} action={b.mode === 'delivery' ? 'delivered' : 'picked_up'}>
                {b.mode === 'delivery' ? 'Delivered' : 'Collected'}
              </Act>
              <Act booking={b} action="not_bought">Saw it, did not buy</Act>
              {new Date(b.hold_until!) < new Date() && <Act booking={b} action="no_show">Did not come</Act>}
              <Act booking={b} action="cancel">Cancel and refund</Act>
            </div>
          </>
        )}
      </Section>

      <Section title="Refunds to send" bookings={queue.refunds}>
        {b => (
          <>
            <p>Payment reference {b.payments?.reference}. Refund ₹{BOOKING_AMOUNT} in your payment app, then mark it.</p>
            <div className="flex flex-wrap gap-2">
              <Message phone={b.shoppers.phone} text={shopperMessage(forMessage(b))}>Tell the shopper</Message>
              <form action={refundedAction.bind(null, b.id)}><button className="btn-quiet">Refund sent</button></form>
            </div>
          </>
        )}
      </Section>

      <Section title="Lapsed in the last 3 days" bookings={queue.lapsed}>
        {b => <PaymentForm booking={b} />}
      </Section>

      {owed.length > 0 && (
        <section className="space-y-2">
          <h2>Payouts to shops</h2>
          {owed.map(o => (
            <div key={o.shopId} className="panel flex flex-wrap items-center justify-between gap-2">
              <p>{o.shopName}: <strong>₹{o.amount}</strong> for {o.bookingIds.length} booking{o.bookingIds.length > 1 && 's'}</p>
              <form action={paidOutAction.bind(null, o.bookingIds)}><button className="btn-quiet">Paid to shop</button></form>
            </div>
          ))}
        </section>
      )}
    </>
  )
}
