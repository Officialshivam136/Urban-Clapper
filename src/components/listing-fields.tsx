import { AUDIENCES, CATEGORIES, COLOURS, label } from '@/lib/constants'

type Values = { title?: string; category?: string; audience?: string; colour?: string; price?: number }

export function ListingFields({ values = {} }: { values?: Values }) {
  const select = (name: keyof Values, text: string, options: readonly string[]) => (
    <label className="label">{text}
      <select className="field font-normal" name={name} defaultValue={values[name] ?? ''} required>
        <option value="" disabled>Pick one</option>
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
        {select('category', 'Category', CATEGORIES)}
        {select('audience', 'For', AUDIENCES)}
        {select('colour', 'Colour', COLOURS)}
        <label className="label">Price (₹)
          <input className="field font-normal" name="price" inputMode="numeric" defaultValue={values.price} required />
        </label>
      </div>
    </>
  )
}
