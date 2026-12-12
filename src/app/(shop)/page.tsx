import Link from 'next/link'
import { formatKm, parseSearchParams, type RawParams } from '@/lib/browse'
import { search } from '@/lib/catalogue'
import { MAX_RADIUS_KM } from '@/lib/constants'
import { logEvent } from '@/lib/events'
import { photoUrl } from '@/lib/listings'
import { userLocation } from '@/lib/user-location'
import { EmptyRail } from '@/components/art'
import { CategoryChips } from './category-chips'
import { Filters } from './filters'
import { Hero } from './hero'
import { InstallCard } from '@/components/pwa'
import { LocationBar } from './location-bar'
import { LocationGate } from './location-gate'

export default async function BrowsePage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const params = await searchParams
  const here = await userLocation()
  // No location, no products: what is for sale depends on where the shopper is.
  if (!here) return <div className="space-y-4"><Hero /><InstallCard /><LocationGate /></div>
  const query = parseSearchParams(params, here)
  const results = await search(query)
  await logEvent('search')
  const searching = params.filters === 'open'

  return (
    <div className="space-y-4">
      {searching ? <h1>Search</h1> : <Hero />}
      <InstallCard />
      <LocationBar />
      <CategoryChips query={query} />
      <Filters query={query} openRequested={searching} />
      {results.length === 0 ? (
        <div className="panel rise space-y-3 text-center">
          <EmptyRail />
          <p>No pieces within {query.radiusKm} km of you.</p>
          {query.radiusKm < MAX_RADIUS_KM
            ? <Link className="btn" href={`/?radius=${MAX_RADIUS_KM}`}>Look within {MAX_RADIUS_KM} km</Link>
            : <Link className="btn-quiet" href="/">Clear filters</Link>}
        </div>
      ) : (
        <>
          <p role="status" className="text-sm text-muted">{results.length} piece{results.length > 1 && 's'} within {query.radiusKm} km</p>
          <ul key={JSON.stringify(query)} className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3">
            {results.map((item, i) => (
              <li key={item.listing_id} className="rise" style={{ '--i': i } as React.CSSProperties}>
                <Link href={`/listing/${item.listing_id}`} className="card block">
                  <div className="relative">
                    <div className="overflow-hidden rounded-xl bg-line">
                      {item.image_path ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={photoUrl(item.image_path)} alt="" loading="lazy" className="card-photo aspect-[3/4] w-full object-cover" />
                      ) : <div className="aspect-[3/4] w-full" />}
                    </div>
                    <span className="tag absolute bottom-2 left-0">₹{item.price}</span>
                  </div>
                  <h2 className="mt-1.5 text-base">{item.title}</h2>
                  <p className="text-sm text-muted">{item.shop_name}, {formatKm(item.distance_km)}</p>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
