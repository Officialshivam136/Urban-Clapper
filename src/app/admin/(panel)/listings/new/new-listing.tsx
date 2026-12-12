'use client'
import { useActionState, useState } from 'react'
import { ListingFields } from '@/components/listing-fields'
import { SIZES, label } from '@/lib/constants'
import { resizeToJpeg } from '@/lib/resize-image'
import { publishAction, readPhoto, type PhotoState } from '../actions'

export function NewListing({ shops }: { shops: { id: string; name: string }[] }) {
  const [photo, setPhoto] = useState<PhotoState & { preview?: string }>({})
  const [reading, setReading] = useState(false)
  const [shopId, setShopId] = useState(shops[0]?.id ?? '')
  const [sizes, setSizes] = useState<string[]>([])
  const [published, publish, publishing] = useActionState(publishAction, {} as { error?: string })

  async function choose(file: File | undefined) {
    if (!file) return
    setReading(true)
    setPhoto({})
    try {
      const small = await resizeToJpeg(file)
      const form = new FormData()
      form.set('photo', small)
      const result = await readPhoto(form)
      setPhoto({ ...result, preview: URL.createObjectURL(small) })
    } catch {
      setPhoto({ error: 'Could not open this photo. Use a JPEG or PNG.' })
    }
    setReading(false)
  }

  return (
    <div className="space-y-3">
      <label className="label">Shop
        <select className="field font-normal" value={shopId} onChange={e => setShopId(e.target.value)}>
          {shops.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </label>
      <label className="label">Photo of one piece
        <input className="field py-2 font-normal" type="file" accept="image/*" disabled={reading}
          onChange={e => choose(e.target.files?.[0])} />
      </label>
      {reading && <p role="status">Reading the photo…</p>}
      {photo.error && <p role="alert" className="error">{photo.error}</p>}

      {photo.imagePath && (
        // A new key per photo resets the form to that photo's draft.
        <form key={photo.imagePath} action={publish} className="space-y-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo.preview} alt="Chosen piece" className="max-h-72 rounded-md" />
          {!photo.draft && <p className="notice">Could not read the photo, fill in by hand.</p>}
          {published.error && <p role="alert" className="error">{published.error}</p>}
          <input type="hidden" name="shopId" value={shopId} />
          <input type="hidden" name="imagePath" value={photo.imagePath} />
          <ListingFields values={photo.draft ?? {}} />
          <fieldset>
            <legend className="label">Sizes in the shop</legend>
            <div className="flex flex-wrap gap-2">
              {SIZES.map(size => (
                <label key={size} className="flex min-h-11 items-center gap-1 rounded-md border border-line bg-white px-3">
                  <input type="checkbox" name="sizes" value={size} checked={sizes.includes(size)}
                    onChange={e => setSizes(e.target.checked ? [...sizes, size] : sizes.filter(s => s !== size))} />
                  {label(size)}
                </label>
              ))}
            </div>
          </fieldset>
          <button className="btn w-full" disabled={publishing}>{publishing ? 'Publishing…' : 'Publish'}</button>
        </form>
      )}
    </div>
  )
}
