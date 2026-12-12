import Link from 'next/link'
import { farFromMarket, formatKm, parseSearchParams, type RawParams } from '@/lib/browse'
import { search } from '@/lib/catalogue'
import { MAX_RADIUS_KM } from '@/lib/constants'
import { logEvent } from '@/lib/events'
import { photoUrl } from '@/lib/listings'
import { Filters } from './filters'
import { LocationBar } from './location-bar'

export default async function BrowsePage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const query = parseSearchParams(await searchParams)
  const results = await search(query)
  await logEvent('search')
  const location = query.fromMarketCentre ? '' : `lat=${query.lat}&lng=${query.lng}`

  const far = farFromMarket(query, parseSearchParams({}))

  return (
    <div className="space-y-4">
      <h1 className="sr-only">Clothes in shops near you</h1>
      <LocationBar fromMarketCentre={query.fromMarketCentre} />
      <Filters query={query} />
      {results.length === 0 ? (
        <div className="panel space-y-3">
          <p>{far ? `You are about ${far} km from the market, where the shops are.` : `Nothing matches within ${query.radiusKm} km.`}</p>
          {!far && query.radiusKm < MAX_RADIUS_KM && (
            <Link className="btn" href={`/?radius=${MAX_RADIUS_KM}&${location}`}>Look within {MAX_RADIUS_KM} km</Link>
          )}{' '}
          <Link className={far ? 'btn' : 'btn-quiet'} href="/">Show everything near the market</Link>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3">
          {results.map(item => (
            <li key={item.listing_id}>
              <Link href={`/listing/${item.listing_id}${location && `?${location}`}`} className="block">
                <div className="relative">
                  {item.image_path ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photoUrl(item.image_path)} alt="" loading="lazy" className="aspect-[3/4] w-full rounded-md object-cover" />
                  ) : <div className="aspect-[3/4] w-full rounded-md bg-line" />}
                  <span className="tag absolute bottom-2 left-0">₹{item.price}</span>
                </div>
                <h2 className="mt-1 text-base">{item.title}</h2>
                <p className="text-sm text-muted">{item.shop_name}, {formatKm(item.distance_km)}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
