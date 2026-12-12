'use client'
import { useRouter } from 'next/navigation'
import { useCallback, useState } from 'react'
import type { Point } from '@/lib/browse'
import { LOCATION_COOKIE, LOCATION_SECONDS, formatLocation } from '@/lib/location'

/** Asks the device where it is, remembers it for the server, and reloads the page's data. */
export function useLocation() {
  const router = useRouter()
  const [state, setState] = useState<'idle' | 'finding' | 'failed'>('idle')

  const save = useCallback((point: Point) => {
    document.cookie = `${LOCATION_COOKIE}=${formatLocation(point)}; path=/; max-age=${LOCATION_SECONDS}; SameSite=Lax`
    setState('idle')
    router.refresh()
  }, [router])

  const locate = useCallback(() => {
    if (!navigator.geolocation) return setState('failed')
    setState('finding')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => save({ lat: Number(coords.latitude.toFixed(4)), lng: Number(coords.longitude.toFixed(4)) }),
      () => setState('failed'),
      { timeout: 10000, maximumAge: 300000 },
    )
  }, [save])

  return { state, locate, save }
}
