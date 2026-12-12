import { cookies } from 'next/headers'
import Link from 'next/link'
import { Suspense } from 'react'
import { Brand } from '@/components/brand'
import { Splash } from '@/components/splash'
import { BottomNav } from './bottom-nav'

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const seenSplash = (await cookies()).has('uc_splash')
  return (
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col">
      {!seenSplash && <Splash cookie="uc_splash" tag="₹99" caption="holds it for you" line="Clothes from shops near you" />}
      <header className="sticky top-0 z-30 flex items-center gap-2 bg-ink px-4 py-3 text-white">
        <Link href="/" className="flex items-center gap-2 font-display text-xl font-extrabold">
          <Brand />
        </Link>
      </header>
      <main className="flex-1 px-4 pt-4 pb-28">{children}</main>
      <Suspense>
        <BottomNav />
      </Suspense>
    </div>
  )
}
