import { InstallCard } from '@/components/pwa'
import { parseSearchParams, type RawParams } from '@/lib/browse'
import { search } from '@/lib/catalogue'
import { logEvent } from '@/lib/events'
import { photoUrl } from '@/lib/listings'
import { userLocation } from '@/lib/user-location'
import { Hero } from './hero'
import { LocationBar } from './location-bar'
import { LocationGate } from './location-gate'
import { Shop } from './shop'

export default async function BrowsePage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const params = await searchParams
  const here = await userLocation()
  // No location, no products: what is for sale depends on where the shopper is.
  if (!here) return <div className="space-y-4"><Hero /><InstallCard /><LocationGate /></div>
  const query = parseSearchParams(params, here)
  const { items, now } = await search(query)
  await logEvent('search')

  return (
    <Shop items={items} now={now} radiusKm={query.radiusKm} photoBase={photoUrl('')}
      hero={<div className="space-y-4"><Hero /><InstallCard /><LocationBar /></div>} />
  )
}
