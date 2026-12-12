import Link from 'next/link'
import { PageHead } from '@/components/page-head'
import { requireAdmin } from '@/lib/auth'
import { listShops } from '@/lib/shops'
import { NewListing } from '@/components/new-listing'
import { publishAction, readPhoto } from '../actions'

export default async function NewListingPage() {
  await requireAdmin()
  const shops = await listShops()
  return (
    <>
      <PageHead title="Add a piece" sub="One photo, check the details, publish." />
      {shops.length === 0
        ? <p>Add a <Link className="underline" href="/admin/shops/new">shop</Link> first.</p>
        : <div className="panel rise" style={{ '--i': 2 } as React.CSSProperties}><NewListing shops={shops.map(({ id, name }) => ({ id, name }))} readPhoto={readPhoto} publishAction={publishAction} /></div>}
    </>
  )
}
