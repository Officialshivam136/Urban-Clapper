'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import type { SearchQuery } from '@/lib/browse'
import { AUDIENCES, CATEGORIES, COLOURS, MAX_RADIUS_KM, MIN_RADIUS_KM, SIZES, label } from '@/lib/constants'

export function Filters({ query }: { query: SearchQuery }) {
  const router = useRouter()
  const [radius, setRadius] = useState(query.radiusKm)

  // The filters live in the address bar, so back and share both work.
  const apply = (form: HTMLFormElement) => {
    const next = new URLSearchParams()
    for (const [key, value] of new FormData(form)) if (value) next.set(key, String(value))
    if (!query.fromMarketCentre) { next.set('lat', String(query.lat)); next.set('lng', String(query.lng)) }
    router.push(`/?${next}`)
  }

  const select = (name: 'category' | 'audience' | 'colour' | 'size', all: string, options: readonly string[]) => (
    <select className="field" name={name} aria-label={all} defaultValue={query[name] ?? ''}>
      <option value="">{all}</option>
      {options.map(o => <option key={o} value={o}>{label(o)}</option>)}
    </select>
  )
  const active = [query.category, query.audience, query.colour, query.size, query.min, query.max].filter(v => v !== undefined).length

  return (
    <form key={JSON.stringify(query)} onSubmit={e => { e.preventDefault(); apply(e.currentTarget) }} className="space-y-3">
      <label className="block">
        <span className="label">Within {radius} km</span>
        <input type="range" name="radius" min={MIN_RADIUS_KM} max={MAX_RADIUS_KM} value={radius} className="w-full accent-rani"
          onChange={e => setRadius(Number(e.target.value))}
          onPointerUp={e => apply(e.currentTarget.form!)} onKeyUp={e => apply(e.currentTarget.form!)} />
      </label>
      <details className="panel">
        <summary className="cursor-pointer font-semibold">Filters{active > 0 && ` (${active} on)`}</summary>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {select('category', 'Any category', CATEGORIES)}
          {select('audience', 'Anyone', AUDIENCES)}
          {select('size', 'Any size', SIZES)}
          {select('colour', 'Any colour', COLOURS)}
          <input className="field" name="min" inputMode="numeric" placeholder="Min ₹" aria-label="Minimum price" defaultValue={query.min} />
          <input className="field" name="max" inputMode="numeric" placeholder="Max ₹" aria-label="Maximum price" defaultValue={query.max} />
          <button className="btn col-span-2">Show results</button>
        </div>
      </details>
    </form>
  )
}
