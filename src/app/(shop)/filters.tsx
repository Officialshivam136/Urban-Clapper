'use client'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import type { SearchQuery } from '@/lib/browse'
import { AUDIENCES, COLOURS, MAX_RADIUS_KM, MIN_RADIUS_KM, SIZES, label } from '@/lib/constants'

export function Filters({ query, openRequested }: { query: SearchQuery; openRequested: boolean }) {
  const router = useRouter()
  const [radius, setRadius] = useState(query.radiusKm)
  // Stays open while choices apply one by one; the Search button opens it.
  const [open, setOpen] = useState(openRequested)
  const [requested, setRequested] = useState(openRequested)
  if (requested !== openRequested) {
    setRequested(openRequested)
    if (openRequested) setOpen(true)
  }
  const panel = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    if (openRequested) panel.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [openRequested])

  // The filters live in the address bar, so back and share both work.
  const apply = (form: HTMLFormElement) => {
    const next = new URLSearchParams()
    for (const [key, value] of new FormData(form)) if (value) next.set(key, String(value))
    if (!query.fromMarketCentre) { next.set('lat', String(query.lat)); next.set('lng', String(query.lng)) }
    if (openRequested) next.set('filters', 'open') // stay on the Search tab
    router.push(`/?${next}`, { scroll: false })
  }

  const select = (name: 'audience' | 'colour' | 'size', all: string, options: readonly string[]) => (
    <select className="field" name={name} aria-label={all} defaultValue={query[name] ?? ''} onChange={e => apply(e.currentTarget.form!)}>
      <option value="">{all}</option>
      {options.map(o => <option key={o} value={o}>{label(o)}</option>)}
    </select>
  )
  const active = [query.audience, query.colour, query.size, query.min, query.max].filter(v => v !== undefined).length

  return (
    <form key={JSON.stringify(query)} onSubmit={e => { e.preventDefault(); apply(e.currentTarget) }} className="space-y-3">
      <label className="block">
        <span className="label">Within {radius} km</span>
        <input type="range" name="radius" min={MIN_RADIUS_KM} max={MAX_RADIUS_KM} value={radius} className="w-full accent-rani"
          onChange={e => setRadius(Number(e.target.value))}
          onPointerUp={e => apply(e.currentTarget.form!)} onKeyUp={e => apply(e.currentTarget.form!)} />
      </label>
      <input type="hidden" name="category" value={query.category ?? ''} />
      <details ref={panel} className="panel" open={open} onToggle={e => setOpen(e.currentTarget.open)}>
        <summary className="cursor-pointer font-semibold">Filters{active > 0 && ` (${active} on)`}</summary>
        <div className="mt-3 grid grid-cols-2 gap-2">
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
