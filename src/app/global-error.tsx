'use client'
import { ErrorScreen } from '@/components/error-screen'
import './globals.css'

export default function GlobalError(props: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body className="p-4">
        <ErrorScreen {...props} />
      </body>
    </html>
  )
}
