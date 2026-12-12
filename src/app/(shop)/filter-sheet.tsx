'use client'
import { useEffect, useRef, useState } from 'react'
import { Icon } from '@/components/art'
import { COLOURS, MAX_RADIUS_KM, MIN_RADIUS_KM, label } from '@/lib/constants'
import { applyFilters, facetCounts, parseFilters, type Facet, type Filters, type Item } from '@/lib/filters'
import { AUDIENCES, FABRICS, GROUPS, OCCASIONS, SIZES, TYPES, typesFor } from '@/lib/taxonomy'

const SWATCHES: Record<(typeof COLOURS)[number], string> = {
  black: '#111', white: '#fff', grey: '#9aa0a6', red: '#d32f2f', maroon: '#7b1f3a', pink: '#ec6a9c', orange: '#f08a24',
  yellow: '#f5cc22', green: '#2e8b57', blue: '#2f6fd0', navy: '#1f2a5c', purple: '#7e4bbf', brown: '#8a5a3b', beige: '#d9c7a3',
  multicolour: 'conic-gradient(#d32f2f, #f5cc22, #2e8b57, #2f6fd0, #7e4bbf, #d32f2f)',
}

const PRICES = [[undefined, 499], [500, 999], [1000, 1999], [2000, undefined]] as const
const priceName = ([min, max]: (typeof PRICES)[number]) =>
  min === undefined ? 'Under ₹500' : max === undefined ? `₹${min} and above` : `₹${min} to ₹${max}`

const TABS = ['Shopper', 'Category', 'Type', 'Size', 'Colour', 'Price', 'Fabric', 'Occasion', 'Distance', 'More'] as const
type Tab = (typeof TABS)[number]

const row = 'flex min-h-11 cursor-pointer items-center gap-3 border-b border-line/60 px-1'
const digits = (text: string) => (text.replace(/\D/g, '') === '' ? undefined : Number(text.replace(/\D/g, '')))

type Props = { items: Item[]; now: number; filters: Filters; radiusKm: number; onApply: (filters: Filters, radiusKm: number) => void; onClose: () => void }

export function FilterSheet({ items, now, filters, radiusKm, onApply, onClose }: Props) {
  const [draft, setDraft] = useState(filters)
  const [radius, setRadius] = useState(radiusKm)
  const [tab, setTab] = useState<Tab>('Category')
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => { dialog.current?.showModal() }, [])

  const shown = applyFilters(items, draft, now).length
  const set = (change: Partial<Filters>) => setDraft({ ...draft, ...change })
  const toggle = (facet: Facet, value: string) =>
    set({ [facet]: draft[facet].includes(value) ? draft[facet].filter(v => v !== value) : [...draft[facet], value] })

  /** Ticks for one filter. Values that would show nothing are left out unless already ticked. */
  const ticks = (facet: Facet, values: readonly string[], swatch = false) => {
    const counts = facetCounts(items, draft, facet, now)
    const useful = values.filter(v => counts[v] || draft[facet].includes(v))
    if (useful.length === 0) return <p className="text-sm text-muted">Nothing to choose here with your other filters.</p>
    return useful.map(value => (
      <label key={value} className={row}>
        <input type="checkbox" className="size-5 accent-rani" checked={draft[facet].includes(value)} onChange={() => toggle(facet, value)} />
        {swatch && <span className="size-5 rounded-full border border-line" style={{ background: SWATCHES[value as keyof typeof SWATCHES] }} />}
        <span className="mr-auto">{label(value)}</span>
        <span className="text-sm text-muted">{counts[value] ?? 0}</span>
      </label>
    ))
  }

  const pickOne = (name: string, options: { value: string; text: string }[], current: string, choose: (value: string) => void) =>
    options.map(o => (
      <label key={o.value} className={row}>
        <input type="radio" name={name} className="size-5 accent-rani" checked={current === o.value} onChange={() => choose(o.value)} />
        {o.text}
      </label>
    ))

  const panels: Record<Tab, () => React.ReactNode> = {
    Shopper: () => pickOne('audience', [{ value: '', text: 'Everyone' }, ...AUDIENCES.map(a => ({ value: a, text: label(a) }))],
      draft.audience ?? '', v => set({ audience: AUDIENCES.find(a => a === v), type: [], size: [] })),
    Category: () => pickOne('group', [{ value: '', text: 'All categories' }, ...GROUPS.map(g => ({ value: g.id, text: g.name }))],
      draft.group ?? '', v => set({ group: GROUPS.find(g => g.id === v)?.id, type: draft.type.filter(t => !v || TYPES[t as keyof typeof TYPES].group === v), size: [] })),
    Type: () => ticks('type', typesFor(draft.audience, draft.group).map(t => t.id)),
    Size: () => ticks('size', SIZES),
    Colour: () => ticks('colour', COLOURS, true),
    Fabric: () => ticks('fabric', FABRICS),
    Occasion: () => ticks('occasion', OCCASIONS),
    Price: () => (
      <>
        {pickOne('price', [{ value: '-', text: 'Any price' }, ...PRICES.map(p => ({ value: `${p[0] ?? ''}-${p[1] ?? ''}`, text: priceName(p) }))],
          `${draft.min ?? ''}-${draft.max ?? ''}`, v => {
            const [min, max] = v.split('-').map(digits)
            set({ min, max })
          })}
        <div className="mt-3 grid grid-cols-2 gap-2">
          {(['min', 'max'] as const).map(end => (
            <label key={end} className="label">{end === 'min' ? 'From ₹' : 'To ₹'}
              <input className="field font-normal" inputMode="numeric" value={draft[end] ?? ''} onChange={e => set({ [end]: digits(e.target.value) })} />
            </label>
          ))}
        </div>
      </>
    ),
    Distance: () => (
      <label className="block">
        <span className="label">Shops within {radius} km</span>
        <input type="range" min={MIN_RADIUS_KM} max={MAX_RADIUS_KM} value={radius} className="w-full accent-rani" onChange={e => setRadius(Number(e.target.value))} />
      </label>
    ),
    More: () => (
      <>
        <label className={row}><input type="checkbox" className="size-5 accent-rani" checked={draft.delivery} onChange={e => set({ delivery: e.target.checked })} />Shop delivers to you</label>
        <label className={row}><input type="checkbox" className="size-5 accent-rani" checked={draft.fresh} onChange={e => set({ fresh: e.target.checked })} />New this week</label>
      </>
    ),
  }

  const chosen: Partial<Record<Tab, number>> = {
    Shopper: draft.audience ? 1 : 0, Category: draft.group ? 1 : 0, Type: draft.type.length, Size: draft.size.length,
    Colour: draft.colour.length, Fabric: draft.fabric.length, Occasion: draft.occasion.length,
    Price: draft.min !== undefined || draft.max !== undefined ? 1 : 0, More: Number(draft.delivery) + Number(draft.fresh),
  }

  return (
    <dialog ref={dialog} onClose={onClose} aria-label="Filters" className="sheet">
      <div className="flex items-center justify-between border-b border-line px-4 py-2">
        <h2>Filters</h2>
        <button className="flex size-11 items-center justify-center" aria-label="Close filters" onClick={onClose}><Icon name="close" /></button>
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-[7.5rem_1fr]">
        <ul className="overflow-y-auto bg-cloth">
          {TABS.map(t => (
            <li key={t}>
              <button aria-current={tab === t} onClick={() => setTab(t)}
                className={`flex min-h-12 w-full items-center justify-between border-l-4 px-3 text-left text-sm font-semibold ${tab === t ? 'border-rani bg-white text-rani' : 'border-transparent'}`}>
                {t}
                {!!chosen[t] && <span className="rounded-full bg-rani px-1.5 text-xs text-white">{chosen[t]}</span>}
              </button>
            </li>
          ))}
        </ul>
        <div className="overflow-y-auto px-3 py-2">{panels[tab]()}</div>
      </div>
      <div className="grid grid-cols-2 gap-3 border-t border-line p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <button className="btn-quiet" onClick={() => setDraft(parseFilters(new URLSearchParams()))}>Clear all</button>
        <button className="btn" onClick={() => onApply(draft, radius)}>
          {radius === radiusKm ? `Show ${shown} piece${shown === 1 ? '' : 's'}` : `Show within ${radius} km`}
        </button>
      </div>
    </dialog>
  )
}
