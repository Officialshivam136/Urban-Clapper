'use client'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { installGuide } from '@/lib/install'
import { Icon } from './art'

type InstallEvent = Event & { prompt: () => Promise<void> }

// The browser offers installation once, often before the card is on screen, so it is held here.
let offer: InstallEvent | null = null
let done = false
const listeners = new Set<() => void>()
const setOffer = (next: InstallEvent | null) => {
  offer = next
  listeners.forEach(tell => tell())
}
const subscribe = (tell: () => void) => {
  listeners.add(tell)
  return () => { listeners.delete(tell) }
}

/** Mounted once, in the root layout. */
export function Pwa() {
  useEffect(() => {
    // Not in development: a stored file would hide your latest change.
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).catch(() => {})
    }
    const offered = (event: Event) => {
      event.preventDefault()
      setOffer(event as InstallEvent)
    }
    const added = () => {
      done = true
      setOffer(null)
    }
    window.addEventListener('beforeinstallprompt', offered)
    window.addEventListener('appinstalled', added)
    return () => {
      window.removeEventListener('beforeinstallprompt', offered)
      window.removeEventListener('appinstalled', added)
    }
  }, [])
  return null
}

const installed = () => window.matchMedia('(display-mode: standalone)').matches || 'standalone' in navigator && navigator.standalone === true

/** Whether to offer installing, and how: the browser's own prompt when it gave one, written steps when not. */
function useInstall() {
  const event = useSyncExternalStore(subscribe, () => offer, () => null)
  // False on the server, so nothing flashes for someone already inside the installed app.
  const available = useSyncExternalStore(subscribe, () => !done && !installed(), () => false)
  const [guide, setGuide] = useState<ReturnType<typeof installGuide> | null>(null)
  const install = async () => {
    if (!event) return setGuide(installGuide(navigator.userAgent, navigator.maxTouchPoints))
    await event.prompt()
    // The browser lets each offer be used once.
    setOffer(null)
  }
  const sheet = guide && <Guide {...guide} onClose={() => setGuide(null)} />
  return { available, install, sheet }
}

function Guide({ title, steps, onClose }: ReturnType<typeof installGuide> & { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => { dialog.current?.showModal() }, [])
  return (
    <dialog ref={dialog} onClose={onClose} aria-label={title} className="sheet h-auto">
      <div className="space-y-3 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-left font-sans">
        <h2>{title}</h2>
        <ol className="list-decimal space-y-2 pl-5 text-base font-normal">
          {steps.map(step => <li key={step}>{step}</li>)}
        </ol>
        <button className="btn w-full" onClick={onClose}>Got it</button>
      </div>
    </dialog>
  )
}

/** In the header, so installing is always one tap away. */
export function InstallButton() {
  const { available, install, sheet } = useInstall()
  if (!available) return null
  return (
    <>
      <button onClick={install} className="ml-auto flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-haldi px-3 text-sm font-semibold text-ink">
        <Icon name="download" className="size-5" />
        <span>Install<span className="max-[22.5rem]:hidden"> app</span></span>
      </button>
      {sheet}
    </>
  )
}

/** A larger invitation on the home and help pages. */
export function InstallCard() {
  const { available, install, sheet } = useInstall()
  const [hidden, setHidden] = useState(false)
  if (!available || hidden) return null

  return (
    <div className="panel rise flex items-center gap-3">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-haldi max-[22.5rem]:hidden"><Icon name="download" /></span>
      <div className="mr-auto">
        <p className="font-semibold">Get the app</p>
        <p className="text-sm text-muted">Opens from your home screen.</p>
      </div>
      <button className="btn" onClick={install}>Install</button>
      <button className="flex size-11 shrink-0 items-center justify-center text-muted" aria-label="Not now" onClick={() => setHidden(true)}><Icon name="close" className="size-5" /></button>
      {sheet}
    </div>
  )
}
