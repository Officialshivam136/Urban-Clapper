import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { requireShopper } from '@/lib/auth'
import { publicListing } from '@/lib/catalogue'
import { SIZES, label } from '@/lib/constants'
import { isNearby } from '@/lib/location'
import { userLocation } from '@/lib/user-location'
import { BookForm } from './book-form'

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ size?: string }> }

export default async function BookPage({ params, searchParams }: Props) {
  const { id } = await params
  const requested = (await searchParams).size
  const chosen = SIZES.find(s => s === requested)
  if (!chosen) redirect(`/listing/${encodeURIComponent(id)}`)
  const shopper = await requireShopper(`/listing/${id}/book?size=${encodeURIComponent(chosen)}`)
  const listing = await publicListing(id)
  if (!listing) notFound()
  // The piece page explains why, when the location is missing or too far.
  const here = await userLocation()
  if (!here || !isNearby(here, listing.shops)) redirect(`/listing/${id}`)

  if (!listing.listing_sizes.some(s => s.size === chosen && s.status === 'available')) {
    return (
      <p className="notice">
        Size {label(chosen)} is taken. <Link className="underline" href={`/listing/${id}`}>Pick another size</Link>
      </p>
    )
  }
  return (
    <div className="space-y-4">
      <h1>Book {listing.title}, size {label(chosen)}</h1>
      <p><span className="tag">₹{listing.price}</span> <span className="ml-2 text-muted">{listing.shops.name}</span></p>
      <BookForm listingId={id} size={chosen} name={shopper.name} delivers={listing.shops.delivers} radiusKm={listing.shops.delivery_radius_km} />
    </div>
  )
}
