'use client'
import { useEffect } from 'react'

type Props = { cookie: string; tag: string; caption: string; line: string }

/** Opening screen. It fades by itself with CSS; the cookie stops it repeating in this session. */
export function Splash({ cookie, tag, caption, line }: Props) {
  useEffect(() => {
    document.cookie = `${cookie}=1; path=/; SameSite=Lax`
  }, [cookie])
  return (
    <div className="splash" aria-hidden="true">
      <div className="splash-tag flex flex-col items-center">
        <span className="h-[28dvh] w-px bg-white/60" />
        <span className="rounded-2xl bg-haldi px-10 pt-4 pb-7 text-center font-display font-extrabold text-ink">
          <span className="mx-auto mb-5 block size-4 rounded-full bg-ink" />
          <span className="block text-5xl leading-none">{tag}</span>
          <span className="mt-1 block text-sm">{caption}</span>
        </span>
      </div>
      <p className="splash-name mt-10 font-display text-3xl font-extrabold">URBAN CLAPPER</p>
      <p className="splash-name text-white/75">{line}</p>
    </div>
  )
}
