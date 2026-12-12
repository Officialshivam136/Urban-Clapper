import { STALE_DAYS, label, type Size } from '@/lib/constants'
import { photoUrl, type AdminListing } from '@/lib/listings'
import { KeptForm } from './kept-form'
import { ListingFields } from './listing-fields'

const ageDays = (l: AdminListing) => (Date.now() - Date.parse(l.last_confirmed_at)) / 86_400_000

type Props = {
  listings: AdminListing[]
  size: (listingId: string, size: Size, status: 'available' | 'sold') => Promise<void>
  remove: (listingId: string) => Promise<void>
  edit: (listingId: string, form: FormData) => Promise<void>
}

/** Each piece with its stock, for whoever manages it. */
export function PieceList({ listings, size: setSize, remove, edit }: Props) {
  return (
    <ul className="space-y-3">
      {listings.map((listing, i) => (
        <li key={listing.id} className="panel rise space-y-3" style={{ '--i': i } as React.CSSProperties}>
          <div className="flex gap-3">
            {listing.listing_images[0] && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photoUrl(listing.listing_images[0].storage_path)} alt="" loading="lazy" className="h-28 w-21 shrink-0 rounded-lg object-cover" />
            )}
            <div>
              <h2>{listing.title}</h2>
              <p className="text-muted">{listing.shops.name}</p>
              <p className="my-1"><span className="tag">₹{listing.price}</span></p>
              {ageDays(listing) > 10 && (
                <p className="notice">
                  {ageDays(listing) >= STALE_DAYS ? 'Hidden from shoppers: not confirmed for 14 days.' : 'It will be hidden soon unless it is confirmed.'}
                </p>
              )}
            </div>
          </div>
          <ul className="flex flex-wrap gap-2">
            {listing.listing_sizes.map(({ size, status }) => (
              <li key={size}>
                {status === 'held' ? (
                  <span className="inline-flex min-h-11 items-center rounded-md border border-haldi bg-haldi/15 px-3">{label(size)}: held</span>
                ) : (
                  <form action={setSize.bind(null, listing.id, size, status === 'sold' ? 'available' : 'sold')}>
                    <button className="btn-quiet">{label(size)}: {status === 'sold' ? 'sold. Put back' : 'mark sold'}</button>
                  </form>
                )}
              </li>
            ))}
          </ul>
          <details>
            <summary className="min-h-11 cursor-pointer py-2 underline">Edit or remove</summary>
            <KeptForm action={edit.bind(null, listing.id)} className="space-y-3">
              <ListingFields values={listing} />
              <button className="btn">Save changes</button>
            </KeptForm>
            <form action={remove.bind(null, listing.id)} className="mt-3">
              <button className="btn-quiet">Remove this piece</button>
            </form>
          </details>
        </li>
      ))}
    </ul>
  )
}
