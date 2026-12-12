import { notFound } from 'next/navigation'
import { PageHead } from '@/components/page-head'
import { requireAdmin } from '@/lib/auth'
import { getShop } from '@/lib/shops'
import { ShopForm } from '@/components/shop-form'
import { saveShopAction } from '../actions'

export default async function ShopPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin()
  const { id } = await params
  const shop = id === 'new' ? null : await getShop(id)
  if (id !== 'new' && !shop) notFound()
  return (
    <>
      <PageHead title={shop ? shop.name : 'Add shop'} />
      <div className="panel rise" style={{ '--i': 2 } as React.CSSProperties}><ShopForm shop={shop ?? undefined} save={saveShopAction} /></div>
    </>
  )
}
