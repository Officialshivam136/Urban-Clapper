import Link from 'next/link'
import { Brand } from '@/components/brand'
import { requireAdmin } from '@/lib/auth'
import { AdminNav } from './admin-nav'
import { adminSignOut } from './sign-out'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin()
  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col">
      <header className="sticky top-0 z-30 flex items-center gap-2 bg-ink px-4 py-3 text-white">
        <Link href="/admin/bookings" className="flex items-center gap-2 font-display text-xl font-extrabold"><Brand /></Link>
        <span className="rounded-full bg-white/15 px-2 text-xs font-semibold">Admin</span>
        <form action={adminSignOut} className="ml-auto"><button className="min-h-11 underline">Sign out</button></form>
      </header>
      <main className="flex-1 space-y-4 px-4 pt-4 pb-28">{children}</main>
      <AdminNav />
    </div>
  )
}
