'use client'
import { useRouter, useSearchParams } from 'next/navigation'
import { useState } from 'react'
import { EmptyRail, Icon } from '@/components/art'
import { DEFAULT_RADIUS_KM, MAX_RADIUS_KM, label } from '@/lib/constants'
import { COLLECTIONS, SORTS, applyFilters, chips, facetCounts, filtersToQuery, parseFilters, type Filters, type Item, type Sort } from '@/lib/filters'
import { AUDIENCES, GROUPS, TYPES, typesFor } from '@/lib/taxonomy'
import { FilterSheet } from './filter-sheet'
import { ProductCard } from './product-card'

const PAGE = 40

type Props = { items: Item[]; now: number; radiusKm: number; photoBase: string; hero: React.ReactNode }

/** Browsing on the phone: every choice is kept in the address, so back and share both work. */
export function Shop({ items, now, radiusKm, photoBase, hero }: Props) {
  const router = useRouter()
  const params = useSearchParams()
  const filters = parseFilters(new URLSearchParams(params.toString()))
  const [sheet, setSheet] = useState(false)
  const [limit, setLimit] = useState(PAGE)

  const photo = (item: Item) => (item.image_path ? `${photoBase}${item.image_path}` : null)
  const results = applyFilters(items, filters, now)
  const active = chips(filters)
  const home = !filters.group && active.length === 0

  const address = (next: Filters, radius = radiusKm) => {
    const query = new URLSearchParams(filtersToQuery(next))
    if (radius !== DEFAULT_RADIUS_KM) query.set('radius', String(radius))
    return query.size ? `/?${query}` : '/'
  }
  const go = (next: Filters, how: 'push' | 'replace' = 'push') => {
    setLimit(PAGE)
    window.history[how === 'push' ? 'pushState' : 'replaceState'](null, '', address(next))
  }
  const apply = (next: Filters, radius: number) => {
    setSheet(false)
    // A wider search needs new pieces from the server; everything else is already here.
    if (radius !== radiusKm) router.push(address(next, radius))
    else go(next)
  }
  const none = () => parseFilters(new URLSearchParams())

  const forShopper = items.filter(i => !filters.audience || i.audience === filters.audience)
  const tiles = GROUPS.map(group => {
    const inGroup = forShopper.filter(i => TYPES[i.item_type].group === group.id)
    return { ...group, count: inGroup.length, cover: inGroup.find(i => i.image_path) }
  }).filter(t => t.count > 0)
  const collections = COLLECTIONS.map(collection => {
    const preset = { ...parseFilters(new URLSearchParams(collection.query)), audience: filters.audience }
    return { ...collection, preset, count: applyFilters(items, preset, now).length }
  }).filter(c => c.count > 0)
  const typeCounts = filters.group ? facetCounts(items, filters, 'type', now) : {}

  const heading = filters.group
    ? `${filters.audience ? `${label(filters.audience)}: ` : ''}${label(filters.group)}`
    : home ? 'Near you' : 'Results'

  return (
    <div className="space-y-4">
      {home && hero}

      <div role="group" aria-label="Who are you shopping for?" className="grid grid-cols-4 gap-1 rounded-full border border-line bg-white p-1">
        {[undefined, ...AUDIENCES].map(audience => (
          <button key={audience ?? 'all'} aria-pressed={filters.audience === audience}
            onClick={() => go({ ...filters, audience, type: [], size: [] })}
            className="min-h-11 rounded-full text-sm font-semibold aria-pressed:bg-ink aria-pressed:text-white">
            {audience ? label(audience) : 'All'}
          </button>
        ))}
      </div>

      <label className="relative block">
        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted"><Icon name="search" className="size-5" /></span>
        <input type="search" className="field pl-10" placeholder="Search jeans, sarees, sneakers, shops" aria-label="Search"
          value={filters.q} onChange={e => go({ ...filters, q: e.target.value }, 'replace')} />
      </label>

      {home && tiles.length > 0 && (
        <section className="space-y-2">
          <h2>Shop by category</h2>
          <div className="grid grid-cols-4 gap-x-2 gap-y-3">
            {tiles.map((tile, i) => (
              <button key={tile.id} onClick={() => go({ ...filters, group: tile.id })}
                className="card rise flex flex-col items-center gap-1 text-center text-xs font-semibold" style={{ '--i': i } as React.CSSProperties}>
                <span className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-full border border-line bg-white text-ink">
                  {tile.cover
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={photo(tile.cover)!} alt="" loading="lazy" className="card-photo size-full object-cover" />
                    : <Icon name={tile.id} className="size-8" />}
                </span>
                {tile.name}
              </button>
            ))}
          </div>
        </section>
      )}

      {home && collections.length > 0 && (
        <section className="space-y-2">
          <h2>Collections</h2>
          <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 [scrollbar-width:none]">
            {collections.map(c => (
              <button key={c.name} onClick={() => go(c.preset)}
                className={`flex h-32 w-40 shrink-0 snap-start flex-col justify-between rounded-2xl p-3 text-left transition-transform active:scale-95 ${c.colour}`}>
                <span className="font-display text-lg leading-tight font-bold">{c.name}</span>
                <span className="text-xs">{c.line}<br />{c.count} piece{c.count > 1 && 's'}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="flex items-end justify-between gap-3">
        <h2>{heading}</h2>
        {filters.group && <button className="min-h-11 underline" onClick={() => go({ ...filters, group: undefined, type: [], size: [] })}>All categories</button>}
      </div>

      {filters.group && (
        <div role="group" aria-label="Type" className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
          {typesFor(filters.audience, filters.group).filter(t => typeCounts[t.id] || filters.type.includes(t.id)).map(t => (
            <button key={t.id} aria-pressed={filters.type.includes(t.id)} className="pill"
              onClick={() => go({ ...filters, type: filters.type.includes(t.id) ? filters.type.filter(v => v !== t.id) : [...filters.type, t.id] })}>
              {t.name} <span className="opacity-60">{typeCounts[t.id] ?? 0}</span>
            </button>
          ))}
        </div>
      )}

      <div className="sticky top-[3.5rem] z-20 -mx-4 flex items-center gap-2 border-y border-line bg-white px-4 py-2">
        <p role="status" className="mr-auto text-sm leading-tight whitespace-nowrap text-muted">
          <span className="block font-semibold text-ink">{results.length} piece{results.length !== 1 && 's'}</span>
          within {radiusKm} km
        </p>
        <select className="min-h-11 min-w-0 rounded-md border border-line bg-white px-2 text-sm font-semibold" aria-label="Sort" value={filters.sort}
          onChange={e => go({ ...filters, sort: e.target.value as Sort })}>
          {Object.entries(SORTS).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
        </select>
        <button className="btn-quiet shrink-0 gap-1.5 text-sm" onClick={() => setSheet(true)}>
          <Icon name="sliders" className="size-5" />Filters
          {active.length > 0 && <span className="rounded-full bg-rani px-1.5 text-xs text-white">{active.length}</span>}
        </button>
      </div>

      {active.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {active.map(chip => (
            <button key={chip.label} className="pill flex items-center gap-1" aria-label={`Remove ${chip.label}`} onClick={() => go(chip.without)}>
              {chip.label}<Icon name="close" className="size-4" />
            </button>
          ))}
          <button className="min-h-11 text-sm underline" onClick={() => go(none())}>Clear all</button>
        </div>
      )}

      {results.length === 0 ? (
        <div className="panel rise space-y-3 text-center">
          <EmptyRail />
          <p>Nothing matches within {radiusKm} km of you.</p>
          {active.length > 0 || filters.group
            ? <button className="btn-quiet" onClick={() => go(none())}>Clear filters</button>
            : radiusKm < MAX_RADIUS_KM && <button className="btn" onClick={() => router.push(address(filters, MAX_RADIUS_KM))}>Look within {MAX_RADIUS_KM} km</button>}
        </div>
      ) : (
        <>
          <ul className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3">
            {results.slice(0, limit).map((item, i) => <ProductCard key={item.listing_id} item={item} photo={photo(item)} now={now} index={i % PAGE} />)}
          </ul>
          {results.length > limit && <button className="btn-quiet w-full" onClick={() => setLimit(limit + PAGE)}>Show more</button>}
        </>
      )}

      {sheet && <FilterSheet items={items} now={now} filters={filters} radiusKm={radiusKm} onApply={apply} onClose={() => setSheet(false)} />}
    </div>
  )
}
