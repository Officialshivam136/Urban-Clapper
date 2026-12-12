import Link from 'next/link'
import { Icon } from '@/components/art'
import { parseSearchParams } from '@/lib/browse'
import { search } from '@/lib/catalogue'
import { label } from '@/lib/constants'
import { photoUrl } from '@/lib/listings'
import { AUDIENCES, GROUPS, typesFor } from '@/lib/taxonomy'
import { userLocation } from '@/lib/user-location'
import { LocationGate } from '../location-gate'

/** Everything the market sells, for men, women or kids, with what is near the shopper now. */
export default async function CategoriesPage({ searchParams }: { searchParams: Promise<{ audience?: string }> }) {
  const here = await userLocation()
  if (!here) return <LocationGate />
  const requested = (await searchParams).audience
  const who = AUDIENCES.find(a => a === requested) ?? 'men'
  const { items } = await search(parseSearchParams({}, here))
  const mine = items.filter(i => i.audience === who)

  return (
    <div className="space-y-5">
      <h1>Categories</h1>
      <nav aria-label="Who are you shopping for?" className="grid grid-cols-3 gap-1 rounded-full border border-line bg-white p-1">
        {AUDIENCES.map(a => (
          <Link key={a} href={`/categories?audience=${a}`} replace scroll={false} aria-current={a === who ? 'page' : undefined}
            className="flex min-h-11 items-center justify-center rounded-full text-sm font-semibold aria-[current=page]:bg-ink aria-[current=page]:text-white">
            {label(a)}
          </Link>
        ))}
      </nav>
      {GROUPS.map(group => {
        const types = typesFor(who, group.id)
        if (types.length === 0) return null
        const total = mine.filter(i => types.some(t => t.id === i.item_type)).length
        return (
          <section key={group.id} className="panel space-y-3">
            <Link href={`/?audience=${who}&group=${group.id}`} className="flex min-h-11 items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-full bg-haldi"><Icon name={group.id} /></span>
              <h2 className="mr-auto">{group.name}</h2>
              <span className="text-sm text-muted">{total ? `${total} nearby` : 'None nearby yet'}</span>
            </Link>
            <ul className="grid grid-cols-3 gap-3">
              {types.map(t => {
                const pieces = mine.filter(i => i.item_type === t.id)
                const cover = pieces.find(i => i.image_path)?.image_path
                const tile = (
                  <>
                    <span className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl bg-cloth text-ink">
                      {cover
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img src={photoUrl(cover)} alt="" loading="lazy" className="card-photo size-full object-cover" />
                        : <Icon name={group.id} className="size-8" />}
                    </span>
                    <span className="mt-1 block text-sm font-semibold">{t.name}</span>
                    <span className="block text-xs text-muted">{pieces.length || 'None'}</span>
                  </>
                )
                return (
                  <li key={t.id} className="text-center">
                    {pieces.length
                      ? <Link href={`/?audience=${who}&group=${group.id}&type=${t.id}`} className="card block">{tile}</Link>
                      : <div className="opacity-45">{tile}</div>}
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
