import Link from 'next/link'
import { requireAdmin } from '@/lib/auth'
import { adminSignOut } from './sign-out'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin()
  return (
    <div className="mx-auto max-w-3xl">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-1 bg-ink px-4 py-3 text-white">
        <span className="font-display text-lg font-extrabold">URBAN CLAPPER admin</span>
        <nav className="flex flex-wrap gap-4 underline">
          <Link href="/admin/bookings">Bookings</Link>
          <Link href="/admin/listings">Listings</Link>
          <Link href="/admin/shops">Shops</Link>
          <Link href="/admin/dashboard">Numbers</Link>
        </nav>
        <form action={adminSignOut} className="ml-auto"><button className="underline">Sign out</button></form>
      </header>
      <main className="space-y-4 px-4 py-4">{children}</main>
    </div>
  )
}
