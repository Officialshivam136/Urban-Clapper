'use client'
import { startTransition } from 'react'

/** A form that keeps what was chosen after it is sent. React's own `action` prop clears it, even on a validation error. */
export function KeptForm({ action, ...props }: { action: (form: FormData) => void } & Omit<React.FormHTMLAttributes<HTMLFormElement>, 'action' | 'onSubmit'>) {
  return (
    <form {...props} onSubmit={e => {
      e.preventDefault()
      const data = new FormData(e.currentTarget)
      startTransition(() => action(data))
    }} />
  )
}
