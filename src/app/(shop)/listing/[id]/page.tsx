import Link from 'next/link'
import { notFound } from 'next/navigation'
import { distanceKm, formatKm, mapUrl, parseSearchParams, type RawParams } from '@/lib/browse'
import { publicListing } from '@/lib/catalogue'
import { BOOKING_AMOUNT, SIZES, label } from '@/lib/constants'
import { logEvent } from '@/lib/events'
import { photoUrl } from '@/lib/listings'

type Props = { params: Promise<{ id: string }>; searchParams: Promise<RawParams> }

export default async function ListingPage({ params, searchParams }: Props) {
  const listing = await publicListing((await params).id)
  if (!listing) notFound()
  const query = parseSearchParams(await searchParams)
  const shop = listing.shops
  await logEvent('listing_view', { shopId: shop.id, listingId: listing.id })

  const sizes = [...listing.listing_sizes].sort((a, b) => SIZES.indexOf(a.size) - SIZES.indexOf(b.size))
  const open = sizes.filter(s => s.status === 'available')

  return (
    <article className="space-y-4">
      <Link href="/" className="btn-quiet">Back to all pieces</Link>
      {listing.listing_images[0] && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photoUrl(listing.listing_images[0].storage_path)} alt={listing.title} className="rise max-h-[70dvh] w-full rounded-xl object-cover" />
      )}
      <div className="rise space-y-2" style={{ '--i': 2 } as React.CSSProperties}>
        <span className="tag text-xl">₹{listing.price}</span>
        <h1>{listing.title}</h1>
        <p className="text-muted">
          {shop.name}, {formatKm(distanceKm(query, shop))} {query.fromMarketCentre ? 'from the market centre' : 'away'}
        </p>
        {shop.hours && <p className="text-muted">Open {shop.hours}</p>}
        <a className="underline" href={mapUrl(shop)} target="_blank" rel="noreferrer">Open in Google Maps</a>
        {shop.delivers && <p>Shop delivers up to {shop.delivery_radius_km} km.</p>}
      </div>

      {open.length === 0 ? (
        <p className="notice">Every size is taken right now. <Link className="underline" href="/">See other pieces</Link></p>
      ) : (
        <form action={`/listing/${listing.id}/book`} className="space-y-3">
          <fieldset>
            <legend className="label">Choose your size</legend>
            <div className="flex flex-wrap gap-2">
              {sizes.map(({ size, status }) => (
                <label key={size} className="size-choice flex min-h-11 min-w-14 cursor-pointer items-center justify-center rounded-md border border-line bg-white px-3 font-semibold has-checked:border-rani has-checked:bg-rani has-checked:text-white has-disabled:text-muted has-disabled:line-through">
                  <input type="radio" name="size" value={size} disabled={status !== 'available'} required className="sr-only" />
                  {label(size)}
                </label>
              ))}
            </div>
          </fieldset>
          <button className="btn w-full">Book for ₹{BOOKING_AMOUNT}</button>
          <p className="text-sm text-muted">₹{BOOKING_AMOUNT} is part of the price. <Link className="underline" href="/policy">Refund rules</Link></p>
        </form>
      )}
    </article>
  )
}
