import Link from 'next/link'
import { requireAdmin } from '@/lib/auth'
import { listShops } from '@/lib/shops'

export default async function ShopsPage() {
  await requireAdmin()
  const shops = await listShops()
  return (
    <>
      <div className="flex items-center justify-between">
        <h1>Shops</h1>
        <Link className="btn" href="/admin/shops/new">Add shop</Link>
      </div>
      {shops.length === 0 && <p>No shops yet. Add the first one.</p>}
      <ul className="space-y-2">
        {shops.map(shop => (
          <li key={shop.id} className="panel flex items-center justify-between gap-3">
            <div>
              <h2>{shop.name}</h2>
              <p className="text-muted">{shop.owner_name}, {shop.whatsapp_number}. {shop.status === 'live' ? 'Live' : shop.status === 'paused' ? 'Paused' : 'Pending'}</p>
            </div>
            <Link className="btn-quiet" href={`/admin/shops/${shop.id}`}>Edit</Link>
          </li>
        ))}
      </ul>
    </>
  )
}
