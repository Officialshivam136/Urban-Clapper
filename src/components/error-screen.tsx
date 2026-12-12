'use client'
import { useEffect } from 'react'
import { EmptyRail } from './art'

export function ErrorScreen({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => { console.error(error) }, [error])
  const code = error instanceof Error && 'digest' in error ? String(error.digest) : undefined
  return (
    <div role="alert" className="panel space-y-3 text-center">
      <EmptyRail />
      <h1>Something went wrong</h1>
      <p>Check your internet and try again.</p>
      <button className="btn" onClick={() => retry()}>Try again</button>
      {code && <p className="text-sm text-muted">Error code {code}</p>}
    </div>
  )
}
