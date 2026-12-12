'use client'
import { useRouter, useSearchParams } from 'next/navigation'
import { useState } from 'react'

export function LocationBar({ fromMarketCentre }: { fromMarketCentre: boolean }) {
  const router = useRouter()
  const params = useSearchParams()
  const [state, setState] = useState<'idle' | 'finding' | 'failed'>('idle')

  const go = (change: (p: URLSearchParams) => void) => {
    const next = new URLSearchParams(params)
    change(next)
    router.push(`/?${next}`)
  }

  const useMine = () => {
    if (!navigator.geolocation) return setState('failed')
    setState('finding')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setState('idle')
        go(p => { p.set('lat', coords.latitude.toFixed(4)); p.set('lng', coords.longitude.toFixed(4)) })
      },
      () => setState('failed'),
      { timeout: 10000, maximumAge: 300000 },
    )
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <p className="mr-auto font-semibold">{fromMarketCentre ? 'Showing shops near the market' : 'Showing shops near you'}</p>
        {fromMarketCentre ? (
          <button className={`btn-quiet ${state === 'finding' ? 'pulse' : ''}`} onClick={useMine} disabled={state === 'finding'}>
            {state === 'finding' ? 'Finding you…' : 'Use my location'}
          </button>
        ) : (
          <button className="btn-quiet" onClick={() => go(p => { p.delete('lat'); p.delete('lng') })}>Browse from the market</button>
        )}
      </div>
      {state === 'failed' && (
        <p role="alert" className="notice">We could not get your location, so these results are from the market centre.</p>
      )}
    </div>
  )
}
