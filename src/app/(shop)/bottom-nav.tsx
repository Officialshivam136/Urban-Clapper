'use client'
import { usePathname, useSearchParams } from 'next/navigation'
import { TabBar, type Tab } from '@/components/tab-bar'

const TABS: Tab[] = [
  { name: 'Home', href: '/', icon: 'home' },
  { name: 'Search', href: '/?filters=open', icon: 'search' },
  { name: 'Bookings', href: '/bookings', icon: 'bag' },
  { name: 'Help', href: '/policy', icon: 'help' },
]

export function BottomNav() {
  const path = usePathname()
  const searching = useSearchParams().get('filters') === 'open'
  const current = path === '/bookings' ? 'Bookings' : path === '/policy' ? 'Help' : path === '/' ? (searching ? 'Search' : 'Home') : ''
  return <TabBar tabs={TABS} current={current} width="max-w-2xl" />
}
