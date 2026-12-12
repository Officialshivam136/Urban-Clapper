'use client'
import { useState } from 'react'
import { COLOURS, label } from '@/lib/constants'
import { AUDIENCES, FABRICS, GROUPS, OCCASIONS, sizesFor, typesFor, type Audience, type ItemType } from '@/lib/taxonomy'

type Values = { title?: string; item_type?: string; audience?: string; colour?: string; price?: number; fabric?: string | null; occasion?: string | null }

export function ListingFields({ values = {}, withSizes = false }: { values?: Values; withSizes?: boolean }) {
  const [audience, setAudience] = useState(values.audience ?? '')
  const [itemType, setItemType] = useState(values.item_type ?? '')
  const [sizes, setSizes] = useState<string[]>([])
  const types = audience ? typesFor(audience as Audience) : []
  const chosenType = types.some(t => t.id === itemType) ? itemType : ''
  const offered = chosenType ? sizesFor(chosenType as ItemType, audience as Audience) : []

  const select = (name: 'colour' | 'fabric' | 'occasion', text: string, options: readonly string[], required = true) => (
    <label className="label">{text}
      <select className="field font-normal" name={name} defaultValue={values[name] ?? ''} required={required}>
        <option value="" disabled={required}>{required ? 'Pick one' : 'Not sure'}</option>
        {options.map(o => <option key={o} value={o}>{label(o)}</option>)}
      </select>
    </label>
  )
  return (
    <>
      <label className="label">Title
        <input className="field font-normal" name="title" defaultValue={values.title} maxLength={80} required />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="label">For
          <select className="field font-normal" name="audience" value={audience} required
            onChange={e => { setAudience(e.target.value); setSizes([]) }}>
            <option value="" disabled>Pick one</option>
            {AUDIENCES.map(a => <option key={a} value={a}>{label(a)}</option>)}
          </select>
        </label>
        <label className="label">What it is
          <select className="field font-normal" name="item_type" value={chosenType} required disabled={!audience}
            onChange={e => { setItemType(e.target.value); setSizes([]) }}>
            <option value="" disabled>{audience ? 'Pick one' : 'Pick who first'}</option>
            {GROUPS.map(group => (
              <optgroup key={group.id} label={group.name}>
                {types.filter(t => t.group === group.id).map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
        {select('colour', 'Colour', COLOURS)}
        <label className="label">Price (₹)
          <input className="field font-normal" name="price" inputMode="numeric" defaultValue={values.price} required />
        </label>
        {select('fabric', 'Fabric', FABRICS, false)}
        {select('occasion', 'Occasion', OCCASIONS, false)}
      </div>
      {withSizes && (
        <fieldset>
          <legend className="label">Sizes in the shop</legend>
          {offered.length === 0 && <p className="text-sm text-muted">Pick who it is for and what it is.</p>}
          <div className="flex flex-wrap gap-2">
            {offered.map(size => (
              <label key={size} className="flex min-h-11 items-center gap-1 rounded-md border border-line bg-white px-3">
                <input type="checkbox" name="sizes" value={size} checked={sizes.includes(size)}
                  onChange={e => setSizes(e.target.checked ? [...sizes, size] : sizes.filter(s => s !== size))} />
                {label(size)}
              </label>
            ))}
          </div>
        </fieldset>
      )}
    </>
  )
}
