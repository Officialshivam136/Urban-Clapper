'use client'
import { useActionState, useState } from 'react'
import { Icon } from '@/components/art'
import { KeptForm } from '@/components/kept-form'
import { ListingFields } from '@/components/listing-fields'
import { resizeToJpeg } from '@/lib/resize-image'
import type { Draft } from '@/lib/ai/draft-listing'

export type PhotoState = { imagePath?: string; draft?: Draft | null; error?: string }
type Props = {
  shops: { id: string; name: string }[]
  readPhoto: (form: FormData) => Promise<PhotoState>
  publishAction: (prev: { error?: string }, form: FormData) => Promise<{ error?: string }>
}

export function NewListing({ shops, readPhoto, publishAction }: Props) {
  const [photo, setPhoto] = useState<PhotoState & { preview?: string }>({})
  const [reading, setReading] = useState(false)
  const [shopId, setShopId] = useState(shops[0]?.id ?? '')
  const [published, publish, publishing] = useActionState(publishAction, {} as { error?: string })

  async function choose(file: File | undefined) {
    if (!file) return
    setReading(true)
    setPhoto({})
    const small = await resizeToJpeg(file).catch(() => null)
    if (!small) {
      setPhoto({ error: 'Could not open this photo. Use a JPEG or PNG.' })
    } else {
      const form = new FormData()
      form.set('photo', small)
      try {
        const result = await readPhoto(form)
        setPhoto({ ...result, preview: URL.createObjectURL(small) })
      } catch {
        setPhoto({ error: 'Could not upload the photo. Check your internet and choose it again.' })
      }
    }
    setReading(false)
  }

  return (
    <div className="space-y-3">
      {shops.length > 1 && <label className="label">Shop
        <select className="field font-normal" value={shopId} onChange={e => setShopId(e.target.value)}>
          {shops.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </label>}
      <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-rani/50 bg-rani/5 p-6 text-center font-semibold has-focus-visible:outline-3 has-focus-visible:outline-rani">
        <span className={`flex size-14 items-center justify-center rounded-full bg-rani text-white ${reading ? 'pulse' : ''}`}><Icon name="camera" className="size-7" /></span>
        {photo.imagePath ? 'Choose a different photo' : 'Take or choose a photo of one piece'}
        <input className="sr-only" type="file" accept="image/*" disabled={reading} onChange={e => choose(e.target.files?.[0])} />
      </label>
      {reading && <div role="status" className="space-y-2"><div className="skeleton h-40 w-full" /><p>Reading the photo…</p></div>}
      {photo.error && <p role="alert" className="error">{photo.error}</p>}

      {photo.imagePath && (
        // A new key per photo resets the form to that photo's draft.
        <KeptForm key={photo.imagePath} action={publish} className="space-y-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo.preview} alt="Chosen piece" className="rise mx-auto max-h-72 rounded-xl" />
          {!photo.draft && <p className="notice">Could not read the photo, fill in by hand.</p>}
          {published.error && <p role="alert" className="error">{published.error}</p>}
          <input type="hidden" name="shopId" value={shopId} />
          <input type="hidden" name="imagePath" value={photo.imagePath} />
          <ListingFields values={photo.draft ?? {}} withSizes />
          <button className="btn w-full" disabled={publishing}>{publishing ? 'Publishing…' : 'Publish'}</button>
        </KeptForm>
      )}
    </div>
  )
}
