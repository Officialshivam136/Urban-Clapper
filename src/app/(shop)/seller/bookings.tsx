import { label } from '@/lib/constants'
import type { ShopAction, ShopBooking } from '@/lib/seller'
import { bookingAction } from './actions'

function choices(b: ShopBooking): [ShopAction, string][] {
  if (b.status === 'awaiting_shop') return [['shop_yes', 'Yes, I have it'], ['shop_no', 'No, it is sold']]
  const done: [ShopAction, string] = b.mode === 'delivery' ? ['delivered', 'Delivered'] : ['picked_up', 'Picked up']
  const lapsed = b.hold_until !== null && Date.parse(b.hold_until) < Date.now()
  return [done, ['not_bought', 'Saw it, did not buy'], ...(lapsed ? [['no_show', 'Did not come'] as [ShopAction, string]] : [])]
}

export function ShopBookings({ bookings }: { bookings: ShopBooking[] }) {
  if (bookings.length === 0) return null
  return (
    <section className="space-y-3">
      <h2>Bookings ({bookings.length})</h2>
      {bookings.map(b => (
        <div key={b.id} className="panel space-y-2">
          <p className="font-semibold">{b.title}, size {label(b.size)}</p>
          <p className="text-sm text-muted">
            Code {b.code}, ₹{b.price}. {b.status === 'awaiting_shop' ? 'Is it still in your shop?' : b.mode === 'delivery' ? `Deliver to: ${b.delivery_address}` : 'The customer will come with this code.'}
          </p>
          <div className="flex flex-wrap gap-2">
            {choices(b).map(([action, text], i) => (
              <form key={action} action={bookingAction.bind(null, b.id, action)}>
                <button className={i === 0 ? 'btn' : 'btn-quiet'}>{text}</button>
              </form>
            ))}
          </div>
        </div>
      ))}
    </section>
  )
}
