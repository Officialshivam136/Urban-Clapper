import 'server-only'
import type { SearchQuery } from './browse'
import { expireUnpaid } from './bookings'
import { STALE_DAYS } from './constants'
import type { Item } from './filters'
import type { Audience, ItemType, Size } from './taxonomy'
import { db, must } from './db'

export async function search(query: SearchQuery) {
  await expireUnpaid()
  const items = await must<Item[]>(db().rpc('search_listings', { p_lat: query.lat, p_lng: query.lng, p_radius_km: query.radiusKm }))
  // The time goes with the list, so the server and the phone agree on what is new.
  return { items, now: Date.now() }
}

export type PublicListing = {
  id: string
  title: string
  price: number
  item_type: ItemType
  audience: Audience
  colour: string
  fabric: string | null
  occasion: string | null
  last_confirmed_at: string
  status: string
  shops: { id: string; name: string; hours: string; lat: number; lng: number; delivers: boolean; delivery_radius_km: number | null; status: string }
  listing_sizes: { size: Size; status: 'available' | 'held' | 'sold' }[]
  listing_images: { storage_path: string }[]
}

/** A listing a shopper may see; null if hidden, removed, stale or unknown. */
export async function publicListing(id: string): Promise<PublicListing | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null
  await expireUnpaid()
  const { data, error } = await db().from('listings')
    .select('id, title, price, item_type, audience, colour, fabric, occasion, status, last_confirmed_at, shops(id, name, hours, lat, lng, delivers, delivery_radius_km, status), listing_sizes(size, status), listing_images(storage_path)')
    .eq('id', id).maybeSingle()
  if (error) throw new Error(error.message)
  const listing = data as unknown as PublicListing | null
  const fresh = listing && Date.now() - Date.parse(listing.last_confirmed_at) < STALE_DAYS * 86_400_000
  return listing && fresh && listing.status === 'live' && listing.shops.status === 'live' ? listing : null
}
