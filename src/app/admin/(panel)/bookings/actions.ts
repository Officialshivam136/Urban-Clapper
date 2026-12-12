'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/auth'
import { BookingError, applyAction, markRefunded, recordPayment, type BookingAction } from '@/lib/bookings'
import { markPaidOut } from '@/lib/payouts'

async function run(change: () => Promise<unknown>) {
  let message = ''
  try {
    await change()
  } catch (error) {
    if (!(error instanceof BookingError)) throw error
    message = error.code === 'DUPLICATE_REFERENCE'
      ? 'That payment reference is already on another booking. Check it and enter it again.'
      : 'That booking had already changed. Here is its current state.'
  }
  revalidatePath('/admin/bookings')
  redirect(message ? `/admin/bookings?message=${encodeURIComponent(message)}` : '/admin/bookings')
}

export async function paymentAction(bookingId: string, form: FormData) {
  await requireAdmin()
  const reference = String(form.get('reference') ?? '').trim().slice(0, 100)
  if (!reference) redirect(`/admin/bookings?message=${encodeURIComponent('Enter the payment reference.')}`)
  await run(async () => {
    const booking = await recordPayment(bookingId, reference)
    if (booking.status === 'cancelled') {
      redirect(`/admin/bookings?message=${encodeURIComponent('This booking is closed, so the payment is on the refund list below.')}`)
    }
  })
}

export async function bookingAction(bookingId: string, action: BookingAction) {
  await requireAdmin()
  await run(() => applyAction(bookingId, action))
}

export async function refundedAction(bookingId: string) {
  await requireAdmin()
  await run(() => markRefunded(bookingId))
}

export async function paidOutAction(bookingIds: string[]) {
  await requireAdmin()
  await run(() => markPaidOut(bookingIds))
}
