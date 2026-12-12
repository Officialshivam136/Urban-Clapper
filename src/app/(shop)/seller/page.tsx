import type { Metadata } from 'next'
import Link from 'next/link'
import { PieceList } from '@/components/piece-list'
import { ShopForm } from '@/components/shop-form'
import { getShopper } from '@/lib/auth'
import { listListings } from '@/lib/listings'
import { ownShops, shopBookings, shopStats } from '@/lib/seller'
import { ShopBookings } from './bookings'
import { Overview } from './overview'
import { editAction, registerShopAction, removeAction, signOutAction, sizeAction, stillHereAction } from './actions'

export const metadata: Metadata = { title: 'Your shop' }

const MESSAGES: Record<string, string> = {
  registered: 'Your shop is sent for approval. Add your pieces while you wait.',
  added: 'Piece added.',
  saved: 'Saved.',
  confirmed: 'Marked as still in your shop.',
  booked: 'This piece has an open booking. Change it once the booking closes.',
  invalid: 'Check the details and save again.',
  answered: 'Done.',
  stale: 'That booking has already changed. Look again.',
}

export default async function SellerPage({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
  const shopkeeper = await getShopper()
  if (!shopkeeper) {
    return (
      <div className="space-y-4">
        <h1>Sell from your shop</h1>
        <p>Show your clothes and shoes to people nearby. They book for ₹99 and come to your shop to try.</p>
        <Link className="btn w-full" href="/login?returnTo=%2Fseller">Sign in with your mobile number</Link>
        <p className="text-sm text-muted">Use your shop&apos;s WhatsApp number. We send booking questions there.</p>
      </div>
    )
  }

  const { message } = await searchParams
  const shops = await ownShops(shopkeeper.phone)
  const signOut = <form action={signOutAction}><button className="min-h-11 underline">Sign out of {shopkeeper.phone}</button></form>

  if (shops.length === 0) {
    return (
      <div className="space-y-4">
        <h1>Register your shop</h1>
        <p className="text-muted">Stand in your shop and tap &quot;Use my current location&quot;, so people nearby can find you.</p>
        <div className="panel"><ShopForm own save={registerShopAction} /></div>
        {signOut}
      </div>
    )
  }

  const [listings, bookings, stats] = await Promise.all([
    listListings(shops.map(s => s.id)), shopBookings(shopkeeper.phone), shopStats(shopkeeper.phone),
  ])
  return (
    <div className="space-y-4">
      <h1>{shops.map(s => s.name).join(', ')}</h1>
      {message && MESSAGES[message] && <p role="status" className="notice">{MESSAGES[message]}</p>}
      <ShopBookings bookings={bookings} />
      {shops.map(shop => (
        <div key={shop.id} className="flex flex-wrap items-center gap-2">
          <p className="mr-auto">
            {shop.status === 'live' && 'Shoppers within 5 km can see your shop.'}
            {shop.status === 'pending' && 'Waiting for approval. Shoppers cannot see your pieces yet.'}
            {shop.status === 'paused' && 'Your shop is paused and hidden. Ask us to switch it on.'}
          </p>
          <Link className="btn-quiet" href={`/seller/shop/${shop.id}`}>Shop details</Link>
        </div>
      ))}
      <Link className="btn w-full" href="/seller/new">Add a piece</Link>
      {listings.length === 0 ? <p>No pieces yet. Add one from a photo.</p> : (
        <>
          <p className="text-sm text-muted">A piece is hidden if you do not confirm it for 14 days. Mark what is sold, then confirm the rest.</p>
          <form action={stillHereAction}><button className="btn-quiet w-full">The rest are still in my shop</button></form>
          <PieceList listings={listings} size={sizeAction} remove={removeAction} edit={editAction} />
        </>
      )}
      <Overview shops={shops} stats={stats} />
      {signOut}
    </div>
  )
}
