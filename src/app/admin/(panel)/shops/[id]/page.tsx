import { notFound } from 'next/navigation'
import { requireAdmin } from '@/lib/auth'
import { getShop } from '@/lib/shops'
import { ShopForm } from '../shop-form'

export default async function ShopPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin()
  const { id } = await params
  const shop = id === 'new' ? null : await getShop(id)
  if (id !== 'new' && !shop) notFound()
  return (
    <>
      <h1>{shop ? shop.name : 'Add shop'}</h1>
      <ShopForm shop={shop ?? undefined} />
    </>
  )
}
