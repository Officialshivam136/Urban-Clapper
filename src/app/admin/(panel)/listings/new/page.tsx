import Link from 'next/link'
import { requireAdmin } from '@/lib/auth'
import { listShops } from '@/lib/shops'
import { NewListing } from './new-listing'

export default async function NewListingPage() {
  await requireAdmin()
  const shops = await listShops()
  return (
    <>
      <h1>Add a piece</h1>
      {shops.length === 0
        ? <p>Add a <Link className="underline" href="/admin/shops/new">shop</Link> first.</p>
        : <NewListing shops={shops.map(({ id, name }) => ({ id, name }))} />}
    </>
  )
}
