import Link from 'next/link'
import { Icon } from '@/components/art'
import { formatKm } from '@/lib/browse'
import { label } from '@/lib/constants'
import { NEW_DAYS, type Item } from '@/lib/filters'
import { SIZES, TYPES, type Size } from '@/lib/taxonomy'

export function ProductCard({ item, photo, now, index }: { item: Item; photo: string | null; now: number; index: number }) {
  const sizes = [...item.sizes].sort((a, b) => SIZES.indexOf(a as Size) - SIZES.indexOf(b as Size))
  const fresh = now - Date.parse(item.created_at) < NEW_DAYS * 86_400_000
  return (
    <li className="rise" style={{ '--i': index } as React.CSSProperties}>
      <Link href={`/listing/${item.listing_id}`} className="card block">
        <div className="relative">
          <div className="flex aspect-[3/4] items-center justify-center overflow-hidden rounded-xl bg-line text-muted">
            {photo
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={photo} alt="" loading="lazy" className="card-photo size-full object-cover" />
              : <Icon name={TYPES[item.item_type].group} className="size-14" />}
          </div>
          {fresh && <span className="absolute top-2 left-2 rounded-full bg-ink px-2 py-0.5 text-xs font-semibold text-white">New</span>}
          <span className="tag absolute bottom-2 left-0">₹{item.price}</span>
        </div>
        <h2 className="mt-1.5 line-clamp-2 text-base">{item.title}</h2>
        <p className="truncate text-sm text-muted">{item.shop_name}, {formatKm(item.distance_km)}</p>
        <p className="truncate text-xs text-muted">{sizes.map(label).join(', ')}</p>
        {item.delivers_here && <p className="text-xs font-semibold text-rani">Delivers to you</p>}
      </Link>
    </li>
  )
}
