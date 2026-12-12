import Link from 'next/link'
import { ListingFields } from '@/components/listing-fields'
import { requireAdmin } from '@/lib/auth'
import { label } from '@/lib/constants'
import { listListings, photoUrl } from '@/lib/listings'
import { editAction, removeAction, sizeAction } from './actions'

export default async function ListingsPage({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
  await requireAdmin()
  const { message } = await searchParams
  const listings = await listListings()
  return (
    <>
      <div className="flex items-center justify-between">
        <h1>Listings</h1>
        <Link className="btn" href="/admin/listings/new">Add a piece</Link>
      </div>
      {message && <p role="status" className="notice">{message}</p>}
      {listings.length === 0 && <p>No pieces yet. Add one from a shop photo.</p>}
      <ul className="space-y-3">
        {listings.map(listing => (
          <li key={listing.id} className="panel space-y-3">
            <div className="flex gap-3">
              {listing.listing_images[0] && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photoUrl(listing.listing_images[0].storage_path)} alt="" className="size-20 rounded-md object-cover" />
              )}
              <div>
                <h2>{listing.title}</h2>
                <p className="text-muted">{listing.shops.name}, ₹{listing.price}</p>
              </div>
            </div>
            <ul className="flex flex-wrap gap-2">
              {listing.listing_sizes.map(({ size, status }) => (
                <li key={size}>
                  {status === 'held' ? (
                    <span className="inline-flex min-h-11 items-center rounded-md border border-haldi bg-haldi/15 px-3">{label(size)}: held</span>
                  ) : (
                    <form action={sizeAction.bind(null, listing.id, size, status === 'sold' ? 'available' : 'sold')}>
                      <button className="btn-quiet">{label(size)}: {status === 'sold' ? 'sold. Put back' : 'mark sold'}</button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
            <details>
              <summary className="min-h-11 cursor-pointer py-2 underline">Edit or remove</summary>
              <form action={editAction.bind(null, listing.id)} className="space-y-3">
                <ListingFields values={listing} />
                <button className="btn">Save changes</button>
              </form>
              <form action={removeAction.bind(null, listing.id)} className="mt-3">
                <button className="btn-quiet">Remove this piece</button>
              </form>
            </details>
          </li>
        ))}
      </ul>
    </>
  )
}
