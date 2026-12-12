import Link from 'next/link'
import { KeptForm } from '@/components/kept-form'
import { ListingFields } from '@/components/listing-fields'
import { PageHead } from '@/components/page-head'
import { requireAdmin } from '@/lib/auth'
import { STALE_DAYS, label } from '@/lib/constants'
import { listListings, photoUrl, type AdminListing } from '@/lib/listings'
import { stillAvailableMessage, waLink } from '@/lib/whatsapp'
import { editAction, removeAction, sizeAction, stillHereAction } from './actions'

const ageDays = (l: AdminListing) => (Date.now() - Date.parse(l.last_confirmed_at)) / 86_400_000

/** One "what is sold?" message per shop that has something on sale. */
function freshness(listings: AdminListing[]) {
  const shops = new Map<string, { id: string; name: string; phone: string; pieces: { title: string; price: number; sizes: string[] }[] }>()
  for (const l of listings) {
    const sizes = l.listing_sizes.filter(s => s.status !== 'sold').map(s => label(s.size))
    if (l.status !== 'live' || sizes.length === 0) continue
    const shop = shops.get(l.shop_id) ?? { id: l.shop_id, name: l.shops.name, phone: l.shops.whatsapp_number, pieces: [] }
    shop.pieces.push({ title: l.title, price: l.price, sizes })
    shops.set(l.shop_id, shop)
  }
  return [...shops.values()]
}

export default async function ListingsPage({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
  await requireAdmin()
  const { message } = await searchParams
  const listings = await listListings()
  return (
    <>
      <PageHead title="Listings" sub={`${listings.length} piece${listings.length === 1 ? '' : 's'}`}>
        <Link className="btn" href="/admin/listings/new">Add a piece</Link>
      </PageHead>
      {message && <p role="status" className="notice">{message}</p>}
      {freshness(listings).length > 0 && (
        <details className="panel rise">
          <summary className="min-h-11 cursor-pointer py-2 font-semibold">Check stock with shops ({freshness(listings).length})</summary>
          <ul className="divide-y divide-line">
            {freshness(listings).map(shop => (
              <li key={shop.id} className="flex flex-wrap items-center gap-2 py-3">
                <strong className="w-full">{shop.name}</strong>
                <a className="btn-quiet" href={waLink(shop.phone, stillAvailableMessage(shop.pieces))} target="_blank" rel="noreferrer">Ask what is sold</a>
                <form action={stillHereAction.bind(null, shop.id)}><button className="btn-quiet">Rest are still available</button></form>
              </li>
            ))}
          </ul>
        </details>
      )}
      {listings.length === 0 && <p>No pieces yet. Add one from a shop photo.</p>}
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
                    {ageDays(listing) >= STALE_DAYS ? 'Hidden from shoppers: not confirmed for 14 days.' : 'Ask the shop: it will be hidden soon.'}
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
                    <form action={sizeAction.bind(null, listing.id, size, status === 'sold' ? 'available' : 'sold')}>
                      <button className="btn-quiet">{label(size)}: {status === 'sold' ? 'sold. Put back' : 'mark sold'}</button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
            <details>
              <summary className="min-h-11 cursor-pointer py-2 underline">Edit or remove</summary>
              <KeptForm action={editAction.bind(null, listing.id)} className="space-y-3">
                <ListingFields values={listing} />
                <button className="btn">Save changes</button>
              </KeptForm>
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
