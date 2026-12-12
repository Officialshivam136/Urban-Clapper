import Link from 'next/link'
import { PageHead } from '@/components/page-head'
import { requireAdmin } from '@/lib/auth'
import { listShops } from '@/lib/shops'
import { approveShopAction } from './actions'

export default async function ShopsPage() {
  await requireAdmin()
  const all = await listShops()
  const waiting = all.filter(s => s.status === 'pending').length
  const shops = all.sort((a, b) => Number(b.status === 'pending') - Number(a.status === 'pending'))
  return (
    <>
      <PageHead title="Shops" sub={`${shops.filter(s => s.status === 'live').length} live of ${shops.length}${waiting ? `, ${waiting} waiting for approval` : ''}`}>
        <span className="flex gap-2">
          <Link className="btn-quiet bg-white text-ink" href="/admin/plans">Plans</Link>
          <Link className="btn" href="/admin/shops/new">Add shop</Link>
        </span>
      </PageHead>
      {shops.length === 0 && <p>No shops yet. Add the first one.</p>}
      <ul className="space-y-2">
        {shops.map((shop, i) => (
          <li key={shop.id} className="panel rise flex flex-wrap items-center gap-3" style={{ '--i': i } as React.CSSProperties}>
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-haldi font-display text-xl font-bold" aria-hidden="true">{shop.name.charAt(0)}</span>
            <div className="mr-auto min-w-0">
              <h2 className="text-base">{shop.name}</h2>
              <p className="text-sm text-muted">{shop.owner_name}, {shop.whatsapp_number}</p>
              <span className={`inline-block rounded-full px-2 text-xs font-semibold ${shop.status === 'live' ? 'bg-ink text-white' : 'bg-line text-ink'}`}>
                {shop.status === 'live' ? 'Live' : shop.status === 'paused' ? 'Paused' : 'Pending'}
              </span>
            </div>
            {shop.status === 'pending' && (
              <form action={approveShopAction.bind(null, shop.id)}><button className="btn">Approve</button></form>
            )}
            <Link className="btn-quiet" href={`/admin/shops/${shop.id}`}>Edit</Link>
          </li>
        ))}
      </ul>
    </>
  )
}
