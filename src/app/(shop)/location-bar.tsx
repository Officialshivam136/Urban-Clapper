'use client'
import { useLocation } from './use-location'

export function LocationBar() {
  const { state, locate } = useLocation()
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <p className="mr-auto font-semibold">Showing shops near you</p>
        <button className={`btn-quiet ${state === 'finding' ? 'pulse' : ''}`} onClick={locate} disabled={state === 'finding'}>
          {state === 'finding' ? 'Finding you…' : 'Update location'}
        </button>
      </div>
      {state === 'failed' && <p role="alert" className="notice">We could not update your location.</p>}
    </div>
  )
}
