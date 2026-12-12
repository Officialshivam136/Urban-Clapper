'use client'
import { useEffect } from 'react'
import { Icon } from '@/components/art'
import { MAX_RADIUS_KM } from '@/lib/constants'
import { useLocation } from './use-location'

/** Shown in place of products until the shopper's location is known. */
export function LocationGate() {
  const { state, locate, save } = useLocation()

  // Someone who already allowed location is not asked to tap again.
  useEffect(() => {
    navigator.permissions?.query({ name: 'geolocation' }).then(p => p.state === 'granted' && locate()).catch(() => {})
  }, [locate])

  return (
    <div className="panel rise space-y-3 text-center">
      <span className={`mx-auto flex size-16 items-center justify-center rounded-full bg-rani text-white ${state === 'finding' ? 'pulse' : ''}`}>
        <Icon name="pin" className="size-8" />
      </span>
      <h2>Turn on your location</h2>
      <p>You only see pieces from shops within {MAX_RADIUS_KM} km of you, so we need to know where you are.</p>
      {state === 'failed' && (
        <p role="alert" className="error">We could not get your location. Allow it for this site in your browser settings, then try again.</p>
      )}
      <button className="btn w-full" onClick={locate} disabled={state === 'finding'}>
        {state === 'finding' ? 'Finding you…' : 'Allow location'}
      </button>
      {process.env.NODE_ENV === 'development' && (
        <button className="btn-quiet w-full" onClick={() => save({ lat: 26.8467, lng: 80.9462 })}>
          Use the sample market location (testing only)
        </button>
      )}
    </div>
  )
}
