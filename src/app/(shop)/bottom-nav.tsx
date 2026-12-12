'use client'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { Icon, type IconName } from './art'

const ITEMS: { name: string; href: string; icon: IconName }[] = [
  { name: 'Home', href: '/', icon: 'home' },
  { name: 'Search', href: '/?filters=open', icon: 'search' },
  { name: 'Bookings', href: '/bookings', icon: 'bag' },
  { name: 'Help', href: '/policy', icon: 'help' },
]

export function BottomNav() {
  const path = usePathname()
  const searching = useSearchParams().get('filters') === 'open'
  const current = path === '/bookings' ? 'Bookings' : path === '/policy' ? 'Help' : path === '/' ? (searching ? 'Search' : 'Home') : ''

  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-2xl border-t border-line bg-white pb-[env(safe-area-inset-bottom)]">
      <ul className="grid grid-cols-4">
        {ITEMS.map(item => {
          const active = item.name === current
          return (
            <li key={item.name}>
              <Link href={item.href} aria-current={active ? 'page' : undefined}
                className={`flex min-h-16 flex-col items-center justify-center gap-0.5 text-xs font-semibold transition-transform active:scale-90 ${active ? 'text-rani' : 'text-muted'}`}>
                <span className={`rounded-full px-4 py-1 transition-colors ${active ? 'bg-rani/12' : ''}`}>
                  <Icon name={item.icon} />
                </span>
                {item.name}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
