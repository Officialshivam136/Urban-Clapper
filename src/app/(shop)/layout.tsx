import { cookies } from 'next/headers'
import Link from 'next/link'
import { Suspense } from 'react'
import { BottomNav } from './bottom-nav'
import { Splash } from './splash'

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const seenSplash = (await cookies()).has('uc_splash')
  return (
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col">
      {!seenSplash && <Splash />}
      <header className="sticky top-0 z-30 flex items-center gap-2 bg-ink px-4 py-3 text-white">
        <Link href="/" className="flex items-center gap-2 font-display text-xl font-extrabold">
          <span className="h-4 w-6 bg-haldi [clip-path:polygon(8px_0,100%_0,100%_100%,8px_100%,0_50%)]" aria-hidden="true" />
          URBAN CLAPPER
        </Link>
      </header>
      <main className="flex-1 px-4 pt-4 pb-28">{children}</main>
      <Suspense>
        <BottomNav />
      </Suspense>
    </div>
  )
}
