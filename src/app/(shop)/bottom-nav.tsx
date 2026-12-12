'use client'
import { usePathname } from 'next/navigation'
import { TabBar, type Tab } from '@/components/tab-bar'

const TABS: Tab[] = [
  { name: 'Home', href: '/', icon: 'home' },
  { name: 'Categories', href: '/categories', icon: 'all' },
  { name: 'Bookings', href: '/bookings', icon: 'bag' },
  { name: 'Help', href: '/policy', icon: 'help' },
]

export function BottomNav() {
  const path = usePathname()
  const current = path === '/bookings' ? 'Bookings' : path === '/policy' ? 'Help' : path === '/categories' ? 'Categories' : path === '/' ? 'Home' : ''
  return <TabBar tabs={TABS} current={current} width="max-w-2xl" />
}
