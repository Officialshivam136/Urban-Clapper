'use client'
import { useActionState, useState } from 'react'
import type { Shop } from '@/lib/shops'

export type ShopFormState = { error?: string; values?: Record<string, string> }

type Props = {
  shop?: Shop
  save: (prev: ShopFormState, form: FormData) => Promise<ShopFormState>
  /** The shopkeeper's own form has no number (they signed in with it) and no status (the admin approves). */
  own?: boolean
}

export function ShopForm({ shop, save, own }: Props) {
  const [state, action, pending] = useActionState(save, {} as ShopFormState)
  const value = (key: keyof Shop) => state.values?.[key] ?? String(shop?.[key] ?? '')
  const [location, setLocation] = useState({ lat: value('lat'), lng: value('lng') })
  const [note, setNote] = useState('')

  const useHere = () => {
    setNote('Finding your location…')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocation({ lat: coords.latitude.toFixed(6), lng: coords.longitude.toFixed(6) })
        setNote(`Accurate to about ${Math.round(coords.accuracy)} m.`)
      },
      () => setNote('Location is not available. Type the latitude and longitude.'),
      { enableHighAccuracy: true, timeout: 15000 },
    )
  }

  const input = (key: keyof Shop, text: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="label">{text}
      <input className="field font-normal" name={key} defaultValue={value(key)} {...props} />
    </label>
  )

  return (
    <form action={action} className="space-y-3">
      {state.error && <p role="alert" className="error">{state.error}</p>}
      {shop && <input type="hidden" name="id" value={shop.id} />}
      {input('name', 'Shop name', { required: true })}
      {input('owner_name', 'Owner name', { required: true })}
      {!own && input('whatsapp_number', 'WhatsApp number', { required: true, inputMode: 'tel' })}
      {input('address', 'Address', { required: true })}
      {input('hours', 'Hours', { placeholder: '10am - 9pm, closed Tuesday' })}
      <div className="grid grid-cols-2 gap-3">
        <label className="label">Latitude
          <input className="field font-normal" name="lat" inputMode="decimal" required value={location.lat}
            onChange={e => setLocation({ ...location, lat: e.target.value })} />
        </label>
        <label className="label">Longitude
          <input className="field font-normal" name="lng" inputMode="decimal" required value={location.lng}
            onChange={e => setLocation({ ...location, lng: e.target.value })} />
        </label>
      </div>
      <button type="button" className="btn-quiet" onClick={useHere}>Use my current location</button>
      {note && <p className="text-sm text-muted">{note}</p>}
      <label className="flex min-h-11 items-center gap-2">
        <input type="checkbox" name="delivers" defaultChecked={state.values ? state.values.delivers === 'on' : shop?.delivers} />
        Shop delivers
      </label>
      {input('delivery_radius_km', 'Delivers up to (km)', { inputMode: 'decimal' })}
      {!own && <label className="label">Status
        <select className="field font-normal" name="status" defaultValue={value('status') || 'pending'}>
          <option value="pending">Pending (hidden)</option>
          <option value="live">Live</option>
          <option value="paused">Paused (hidden)</option>
        </select>
      </label>}
      <button className="btn w-full" disabled={pending}>{pending ? 'Saving…' : own && !shop ? 'Send for approval' : 'Save shop'}</button>
    </form>
  )
}
