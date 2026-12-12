import { notFound } from 'next/navigation'
import { ShopForm } from '@/components/shop-form'
import { requireShopper } from '@/lib/auth'
import { ownShops } from '@/lib/seller'
import { saveOwnShopAction } from '../../actions'

export default async function SellerShopPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const shop = (await ownShops((await requireShopper('/seller')).phone)).find(s => s.id === id)
  if (!shop) notFound()
  return (
    <div className="space-y-4">
      <h1>Shop details</h1>
      <div className="panel"><ShopForm own shop={shop} save={saveOwnShopAction} /></div>
    </div>
  )
}
