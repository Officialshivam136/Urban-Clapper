import { redirect } from 'next/navigation'
import { NewListing } from '@/components/new-listing'
import { requireShopper } from '@/lib/auth'
import { ownShops } from '@/lib/seller'
import { publishAction, readPhoto } from '../actions'

export default async function SellerNewPiecePage() {
  const shops = await ownShops((await requireShopper('/seller/new')).phone)
  if (shops.length === 0) redirect('/seller')
  return (
    <div className="space-y-4">
      <h1>Add a piece</h1>
      <div className="panel">
        <NewListing shops={shops.map(({ id, name }) => ({ id, name }))} readPhoto={readPhoto} publishAction={publishAction} />
      </div>
    </div>
  )
}
