'use client'
import Link from 'next/link'
import { useActionState, useState } from 'react'
import { BOOKING_AMOUNT } from '@/lib/constants'
import { bookAction } from './actions'

type Props = { listingId: string; size: string; name: string | null; delivers: boolean; radiusKm: number | null }

export function BookForm({ listingId, size, name, delivers, radiusKm }: Props) {
  const [state, action, pending] = useActionState(bookAction, {} as { error?: string })
  const [mode, setMode] = useState('pickup')
  const [address, setAddress] = useState('')
  const [typedName, setTypedName] = useState('')

  return (
    <form action={action} className="space-y-3">
      {state.error && <p role="alert" className="error">{state.error}</p>}
      <input type="hidden" name="listingId" value={listingId} />
      <input type="hidden" name="size" value={size} />
      {!name && (
        <label className="label">Your name
          <input className="field font-normal" name="name" autoComplete="name" required value={typedName} onChange={e => setTypedName(e.target.value)} />
        </label>
      )}
      <fieldset className="space-y-1">
        <legend className="label">How will you get it?</legend>
        <label className="flex min-h-11 items-center gap-2">
          <input type="radio" name="mode" value="pickup" checked={mode === 'pickup'} onChange={() => setMode('pickup')} />
          I will collect it from the shop
        </label>
        {delivers && (
          <label className="flex min-h-11 items-center gap-2">
            <input type="radio" name="mode" value="delivery" checked={mode === 'delivery'} onChange={() => setMode('delivery')} />
            The shop delivers it (up to {radiusKm} km)
          </label>
        )}
      </fieldset>
      {mode === 'delivery' && (
        <label className="label">Delivery address
          <textarea className="field py-2 font-normal" name="address" rows={3} autoComplete="street-address" required value={address} onChange={e => setAddress(e.target.value)} />
        </label>
      )}
      <button className="btn w-full" disabled={pending}>{pending ? 'Booking…' : 'Confirm booking'}</button>
      <p className="text-sm text-muted">
        You pay ₹{BOOKING_AMOUNT} next. It is part of the price. <Link className="underline" href="/policy">Refund rules</Link>
      </p>
    </form>
  )
}
