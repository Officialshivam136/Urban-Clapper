'use client'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { Icon } from './art'

type InstallEvent = Event & { prompt: () => Promise<void> }

// The browser offers installation once, often before the card is on screen, so it is held here.
let offer: InstallEvent | null = null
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
    const installed = () => setOffer(null)
    window.addEventListener('beforeinstallprompt', offered)
    window.addEventListener('appinstalled', installed)
    return () => {
      window.removeEventListener('beforeinstallprompt', offered)
      window.removeEventListener('appinstalled', installed)
    }
  }, [])
  return null
}

const onIphone = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.matchMedia('(display-mode: standalone)').matches

/** Shows only when this phone can install the app and has not yet. */
export function InstallCard() {
  const event = useSyncExternalStore(subscribe, () => offer, () => null)
  // iPhones never send the event; they install from the share menu.
  const iphone = useSyncExternalStore(subscribe, onIphone, () => false)
  const [hidden, setHidden] = useState(false)
  if (hidden || (!event && !iphone)) return null

  return (
    <div className="panel rise flex items-center gap-3">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-haldi"><Icon name="download" /></span>
      <div className="mr-auto">
        <p className="font-semibold">Get the app</p>
        <p className="text-sm text-muted">{event ? 'Opens from your home screen.' : 'Tap Share, then Add to Home Screen.'}</p>
      </div>
      {event
        ? <button className="btn" onClick={async () => { await event.prompt(); setOffer(null) }}>Install</button>
        : <button className="btn-quiet" onClick={() => setHidden(true)}>Close</button>}
    </div>
  )
}
