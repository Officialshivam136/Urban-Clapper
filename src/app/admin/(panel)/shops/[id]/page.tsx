import { notFound } from 'next/navigation'
import { PageHead } from '@/components/page-head'
import { requireAdmin } from '@/lib/auth'
import { getShop } from '@/lib/shops'
import { ShopForm } from '@/components/shop-form'
import { saveShopAction } from '../actions'
import { PlanPanel } from './plan-panel'

export default async function ShopPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ message?: string }> }) {
  await requireAdmin()
  const { id } = await params
  const shop = id === 'new' ? null : await getShop(id)
  if (id !== 'new' && !shop) notFound()
  const { message } = await searchParams
  return (
    <>
      <PageHead title={shop ? shop.name : 'Add shop'} />
      <div className="panel rise" style={{ '--i': 2 } as React.CSSProperties}><ShopForm shop={shop ?? undefined} save={saveShopAction} /></div>
      {shop && <PlanPanel shopId={shop.id} message={message} />}
    </>
  )
}
