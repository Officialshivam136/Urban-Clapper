import Link from 'next/link'

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col">
      <header className="flex items-center justify-between gap-3 bg-ink px-4 py-3 text-white">
        <Link href="/" className="font-display text-xl font-extrabold">URBAN CLAPPER</Link>
        <Link href="/bookings" className="underline">My bookings</Link>
      </header>
      <main className="flex-1 px-4 py-4">{children}</main>
      <footer className="px-4 py-6 text-sm text-muted">
        <Link href="/policy" className="underline">How the ₹99 booking works</Link>
      </footer>
    </div>
  )
}
