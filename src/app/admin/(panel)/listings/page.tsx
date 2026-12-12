import Link from 'next/link'
import { PageHead } from '@/components/page-head'
import { PieceList } from '@/components/piece-list'
import { requireAdmin } from '@/lib/auth'
import { label } from '@/lib/constants'
import { listListings, type AdminListing } from '@/lib/listings'
import { stillAvailableMessage, waLink } from '@/lib/whatsapp'
import { editAction, removeAction, sizeAction, stillHereAction } from './actions'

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
      <PieceList listings={listings} size={sizeAction} remove={removeAction} edit={editAction} />
    </>
  )
}
